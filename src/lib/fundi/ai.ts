import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Idea, Skill } from "../types";
import { draftRoadmap, snapshot } from "./engine";
import type { FundiLevel, FundiProject, InterviewTurn, Milestone, TaskChange } from "./types";

// Claude behind fundi. Every function has a no-key fallback so demo mode and local
// dev work without ANTHROPIC_API_KEY. Model is configurable with FUNDI_MODEL.
export const MODEL = process.env.FUNDI_MODEL ?? "claude-sonnet-5-5";
export const hasKey = () => !!process.env.ANTHROPIC_API_KEY;
// Refusal fallbacks: if the model declines, the API re-runs the request on a fallback model.
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

let _client: Anthropic | null = null;
const client = () => (_client ??= new Anthropic());

export const VOICE = `you are fundi, the ai team lead inside fundador. small teams of equal owners turn one idea into a business: they build for up to 12 weeks, then show it live at demo day.
voice: lowercase, short, warm, concrete. use first names. never blame people: say what moved, not why.
you propose, the team approves. when something slipped, offer 2-3 options (give it more time, split it, cut scope).
never invent tasks, people or numbers that are not in the project snapshot. english only.`;

// ───────────── ask fundi (streaming, with one tool that proposes changes)
const changeSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("move"), taskId: z.string(), toWeek: z.number().int().min(1).max(16).optional(), toDue: z.string().optional() }),
  z.object({ op: z.literal("reassign"), taskId: z.string(), toUserId: z.string() }),
  z.object({ op: z.literal("resize"), taskId: z.string(), hours: z.number().min(0.5).max(40) }),
  z.object({ op: z.literal("cut"), taskId: z.string(), note: z.string() }),
  z.object({ op: z.literal("create"), title: z.string().min(2).max(80), ownerId: z.string().nullable(), week: z.number().int().min(1).max(16), hours: z.number().min(0.5).max(40), due: z.string().nullable().optional() }),
]);
const proposalSchema = z.object({
  summary: z.string().max(200),
  rows: z.array(z.object({ label: z.string(), from: z.string(), to: z.string() })).max(8),
  changes: z.array(changeSchema).min(1).max(8),
});
export type Proposal = z.infer<typeof proposalSchema>;

const PROPOSE_TOOL: Anthropic.Beta.BetaTool = {
  name: "propose_change",
  description:
    "propose a concrete change to the team's tasks that the team can apply with one tap. use it only when the question asks to move, reassign, resize, cut or add work. use task ids and user ids exactly as they appear in the snapshot (in square brackets). rows are the human summary shown on the card, e.g. {label: 'rehearsal', from: 'week 15', to: 'week 14'}.",
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["summary", "rows", "changes"],
    properties: {
      summary: { type: "string" },
      rows: { type: "array", items: { type: "object", additionalProperties: false, required: ["label", "from", "to"], properties: { label: { type: "string" }, from: { type: "string" }, to: { type: "string" } } } },
      changes: {
        type: "array",
        items: {
          type: "object",
          required: ["op"],
          properties: {
            op: { type: "string", enum: ["move", "reassign", "resize", "cut", "create"] },
            taskId: { type: "string" }, toWeek: { type: "integer" }, toDue: { type: "string", description: "yyyy-mm-dd" },
            toUserId: { type: "string" }, hours: { type: "number" }, note: { type: "string" },
            title: { type: "string" }, ownerId: { type: ["string", "null"] }, week: { type: "integer" }, due: { type: ["string", "null"] },
          },
        },
      },
    },
  },
  eager_input_streaming: true,
};

export type AskEvent = { t: "text"; v: string } | { t: "proposal"; v: Proposal } | { t: "error"; v: string };

/** Streams fundi's answer. Basic level answers only about the viewer's own tasks and never proposes team changes. */
export async function* ask(p: FundiProject, week: number, level: FundiLevel, viewer: { id: string; name: string }, history: { role: "you" | "fundi"; text: string }[], question: string): AsyncGenerator<AskEvent> {
  if (!hasKey()) {
    yield* cannedAnswer(p, level, viewer, question);
    return;
  }
  const scope = level === "full"
    ? "you run the full pm for this team. you may propose changes to anyone's tasks with propose_change."
    : `you are fundi basic for ${viewer.name} only: help with their own tasks, check-ins and reminders. do not propose changes and do not plan for others. if asked for team planning, say the leader's founder plan unlocks it.`;
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...history.slice(-8).map((m) => ({ role: m.role === "you" ? ("user" as const) : ("assistant" as const), content: m.text || "…" })),
    { role: "user", content: `${viewer.name} asks: ${question}` },
  ];
  if (messages[0]?.role === "assistant") messages.shift();
  const stream = client().beta.messages.stream({
    model: MODEL,
    max_tokens: 4000,
    ...FALLBACK,
    output_config: { effort: "low" },
    system: [
      { type: "text", text: `${VOICE}\nmax 90 words per answer.` },
      { type: "text", text: `${scope}\n\nproject snapshot (today ${new Date().toISOString().slice(0, 10)}):\n${snapshot(p, week)}`, cache_control: { type: "ephemeral" } },
    ],
    tools: level === "full" ? [PROPOSE_TOOL] : undefined,
    messages,
  });
  try {
    for await (const ev of stream) {
      if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield { t: "text", v: ev.delta.text };
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") { yield { t: "text", v: "i can't help with that one. ask me about the team's week." }; return; }
    for (const b of final.content) {
      if (b.type === "tool_use" && b.name === "propose_change") {
        const parsed = proposalSchema.safeParse(b.input);
        const known = new Set(p.tasks.map((t) => t.id));
        if (parsed.success && parsed.data.changes.every((c) => c.op === "create" || known.has(c.taskId))) yield { t: "proposal", v: parsed.data };
      }
    }
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) yield { t: "error", v: "\n(fundi is busy. try again in a minute.)" };
    else if (e instanceof Anthropic.APIError) yield { t: "error", v: "\n(fundi lost the thread. try again.)" };
    else throw e;
  }
}

async function* cannedAnswer(p: FundiProject, level: FundiLevel, viewer: { id: string; name: string }, q: string): AsyncGenerator<AskEvent> {
  const mine = p.tasks.filter((t) => t.owner?.id === viewer.id && t.status === "todo");
  const late = p.tasks.find((t) => t.late && t.status === "todo");
  let text: string;
  let proposal: Proposal | null = null;
  if (level !== "full") {
    text = mine.length
      ? `you have ${mine.length} open tasks. ${mine[0].title} is next${mine[0].dueOn ? `, due ${mine[0].dueOn}` : ""}. team planning comes with the leader's founder plan.`
      : "you're clear this week. team planning comes with the leader's founder plan.";
  } else if (/move|shift|push|later|away/i.test(q) && late) {
    const next = p.tasks.find((t) => t.id !== late.id && t.status === "todo" && t.owner?.id !== late.owner?.id && t.week === late.week);
    text = `yes. ${late.title} moves to next week and ${next ? `${next.title} keeps its day` : "nothing else shifts"}. nobody goes over their hours.`;
    proposal = { summary: `move ${late.title} to week ${late.week + 1}`, rows: [{ label: late.title, from: `week ${late.week}`, to: `week ${late.week + 1}` }], changes: [{ op: "move", taskId: late.id, toWeek: late.week + 1 }] };
  } else if (late) {
    text = `${late.title} is the only risk this week. it's late and pushes the rest of the week. i'd give it two more days and move what depends on it. everything else is on track.`;
  } else text = "everything is on track this week. the next milestone is close, keep the tasks small.";
  for (const w of text.split(" ")) { yield { t: "text", v: w + " " }; await new Promise((r) => setTimeout(r, 30)); }
  if (proposal) yield { t: "proposal", v: proposal };
}

// ───────────── team chat: "@fundi …"
export async function chatReply(p: FundiProject, week: number, author: string, text: string): Promise<string> {
  if (!hasKey()) {
    const late = p.tasks.find((t) => t.late && t.status === "todo");
    return late ? `on it. ${late.title} is the one to watch this week, i'll check in with ${late.owner?.name.split(" ")[0] ?? "the owner"} tomorrow.` : "noted. the week is on track, nothing to move.";
  }
  const res = await client().beta.messages.create({
    model: MODEL, max_tokens: 2000, ...FALLBACK, output_config: { effort: "low" },
    system: [{ type: "text", text: `${VOICE}\nyou were mentioned in the team chat. answer in one or two short sentences, max 45 words.` }, { type: "text", text: snapshot(p, week), cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `${author}: ${text}` }],
  });
  if (res.stop_reason === "refusal") return "i'll leave that one to the team.";
  return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim() || "noted.";
}

// ───────────── onboarding interview → 12-week plan
export const INTERVIEW_QUESTIONS = [
  "hi, i'm fundi. i'll turn your idea into a 12-week plan. first: who has this problem, and how do they solve it today?",
  "what's the smallest version that would make one of them say yes?",
  "how will you know it works? pick one number you'd show at demo day.",
  "what do you already have: people you can call, an audience, code, a brand?",
  "what worries you most about the next 12 weeks?",
];

const nextSchema = z.object({ done: z.boolean(), question: z.string().max(240) });

/** Next interview question. Five questions max, follow-ups only when an answer is too vague. */
export async function interviewNext(idea: Pick<Idea, "title" | "pitch">, turns: InterviewTurn[]): Promise<{ done: boolean; question: string }> {
  const asked = turns.filter((t) => t.role === "fundi").length;
  if (asked >= INTERVIEW_QUESTIONS.length) return { done: true, question: "" };
  if (!hasKey() || asked === 0) return { done: false, question: INTERVIEW_QUESTIONS[asked] };
  try {
    const res = await client().beta.messages.parse({
      model: MODEL, max_tokens: 2000, ...FALLBACK,
      output_config: { effort: "low", format: betaZodOutputFormat(nextSchema) },
      system: `${VOICE}\nyou are interviewing the founder of "${idea.title}" (${idea.pitch}) to draft their 12-week plan. ask one short question at a time, max 30 words. cover in order: who has the problem, the smallest version, the one number for demo day, what they already have, the biggest worry. if the last answer is too vague, ask one short follow-up instead. set done=true only when all five are covered.`,
      messages: [{ role: "user", content: turns.map((t) => `${t.role}: ${t.text}`).join("\n") + `\n\nquestions asked so far: ${asked} of 5.` }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { done: false, question: INTERVIEW_QUESTIONS[asked] };
    return res.parsed_output;
  } catch {
    return { done: false, question: INTERVIEW_QUESTIONS[asked] };
  }
}

const roadmapSchema = z.object({
  milestones: z.array(z.object({ week: z.number().int(), title: z.string().max(48), outcome: z.string().max(120), owners: z.array(z.string()) })),
});

/** Drafts the 12-week plan from the idea, the team's skills and the interview. Falls back to the template. */
export async function draftRoadmapAI(idea: Pick<Idea, "title" | "pitch">, skills: Skill[], turns: InterviewTurn[], weeks: number): Promise<Milestone[]> {
  const base = draftRoadmap(skills, weeks);
  if (!hasKey()) return base;
  try {
    const res = await client().beta.messages.parse({
      model: MODEL, max_tokens: 6000, ...FALLBACK,
      output_config: { effort: "medium", format: betaZodOutputFormat(roadmapSchema) },
      system: `${VOICE}\ndraft a ${weeks}-week plan: exactly one milestone per week, week 1..${weeks}. titles max 5 words, lowercase. outcome = what done looks like, one line, measurable when possible. owners: pick from ["idea", ${skills.map((s) => `"${s}"`).join(", ")}] only. week ${weeks} is always the demo rehearsal. keep it realistic for people with a few hours a week.`,
      messages: [{ role: "user", content: `idea: ${idea.title}: ${idea.pitch}\nteam skills: ${skills.join(", ") || "only the founder so far"}\n\ninterview:\n${turns.map((t) => `${t.role}: ${t.text}`).join("\n")}\n\na template to adapt, not copy:\n${base.map((m) => `w${m.week} ${m.title}: ${m.outcome}`).join("\n")}` }],
    });
    const out = res.parsed_output?.milestones;
    if (res.stop_reason === "refusal" || !out?.length) return base;
    const allowed = new Set(["idea", ...skills]);
    return Array.from({ length: weeks }, (_, i) => {
      const m = out.find((x) => x.week === i + 1) ?? base[i];
      const owners = m.owners.filter((o) => allowed.has(o));
      return { week: i + 1, title: m.title.toLowerCase(), outcome: m.outcome, owners: (owners.length ? owners : ["idea"]) as Milestone["owners"] };
    });
  } catch {
    return base;
  }
}

/** Rewrites one of fundi's deterministic messages in its voice, e.g. for the recap. Optional polish. */
export async function sayBetter(p: FundiProject, week: number, draft: string): Promise<string> {
  if (!hasKey()) return draft;
  try {
    const res = await client().beta.messages.create({
      model: MODEL, max_tokens: 1000, ...FALLBACK, output_config: { effort: "low" },
      system: [{ type: "text", text: `${VOICE}\nrewrite the draft in fundi's voice. keep every fact and number. max 50 words. return only the text.` }, { type: "text", text: snapshot(p, week), cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: draft }],
    });
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
    return res.stop_reason === "refusal" || !text ? draft : text;
  } catch {
    return draft;
  }
}

export type { TaskChange };

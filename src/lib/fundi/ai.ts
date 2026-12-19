import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Idea, Skill } from "../types";
import { draftRoadmap, snapshot } from "./engine";
import type { FundiLevel, FundiProject, InterviewTurn, Milestone, TaskChange } from "./types";

// Claude behind fundi. v1 fundi is a pm only: the interview, the 12-week plan and polishing
// its own weekly messages. No open questions (that is v2). Every function has a no-key fallback so demo mode and local
// dev work without ANTHROPIC_API_KEY. Model is configurable with FUNDI_MODEL.
export const MODEL = process.env.FUNDI_MODEL ?? "claude-sonnet-5-5";
export const hasKey = () => !!process.env.ANTHROPIC_API_KEY;
// Refusal fallbacks: if the model declines, the API re-runs the request on a fallback model.
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

let _client: Anthropic | null = null;
const client = () => (_client ??= new Anthropic());

export const VOICE = `you are fundi, the ai project manager inside fundador. small teams of equal owners turn one idea into a business: they build for up to 12 weeks, then show it live at demo day.
voice: lowercase, short, warm, concrete. use first names. never blame people: say what moved, not why.
your job: turn what the team wants to build into the main tasks, give each person theirs, track them and keep the team going. you do not answer questions about the idea or do the work yourself.
you propose, the team approves. when something slipped, offer 2-3 options (give it more time, split it, cut scope).
never invent tasks, people or numbers that are not in the project snapshot. english only.`;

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

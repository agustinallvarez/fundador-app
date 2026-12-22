import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Idea, Skill } from "../types";
import { draftRoadmap, snapshot } from "./engine";
import type { FundiLevel, FundiProject, InterviewTurn, Milestone, TaskChange } from "./types";

// Claude behind fundi. v1 fundi is a pm only: the interview, the 12-week plan and polishing
// its own weekly messages. No open questions (that is v2). Every function has a no-key fallback so demo mode and local
// dev work without ANTHROPIC_API_KEY. The same fallback runs when a member didn't allow ai (ai-consent.ts). Model is configurable with FUNDI_MODEL.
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
// Five plain questions. Each has an explanation with an example, used when the founder says they don't get it.
export const INTERVIEW = [
  {
    ask: (t: string) => `hi, i'm fundi, your project manager. i'll ask 5 short questions and turn your answers into a 12-week plan for ${t}. first: who is ${t} for? describe the person who has this problem.`,
    help: (t: string) => `i mean the people who would use ${t}. for example: "freelance designers who lose track of their invoices". who are they, and what do they do today instead?`,
  },
  {
    ask: () => "what's the first small version you could build in a few weeks that one of those people would actually use?",
    help: () => `not the full app, just a first step. for example: "a simple page where they upload an invoice and get a reminder". what would yours be?`,
  },
  {
    ask: () => "how will you know it's working? pick one number you'd like to show at demo day.",
    help: () => `demo day is when every team shows what they built, after 12 weeks. one number proves it works, for example: "50 people signed up" or "10 paying users". what's yours?`,
  },
  {
    ask: () => "what do you already have that helps? people you can ask, followers, code, designs, a name…",
    help: () => `anything that gives you a head start. for example: "a list of 20 designers i know" or "a figma mockup". "nothing yet" is a fine answer too.`,
  },
  {
    ask: () => "last one: what worries you most about the next 12 weeks?",
    help: () => `i'll plan around it. for example: "not finding a developer", "not having time" or "nobody wanting it". what's yours?`,
  },
];

/** Main questions asked so far (re-explanations don't count). */
export const questionsAsked = (turns: InterviewTurn[]) => turns.filter((t) => t.role === "fundi" && !t.help).length;

// "no entiendo", "what do you mean?", "?", "explain"… in english, spanish and portuguese.
const CONFUSED = /^\s*\?+\s*$|no entiendo|no entend[ií]|no se entiende|qu[eé] (quer[eé]s|quieres|significa)|a qu[eé] te refer|c[oó]mo (as[ií]|que)|explica|ejemplo|n[aã]o entendi|o que (quer|signific)|don'?t (understand|get)|do not (understand|get)|what do you mean|not sure what you mean|what does that mean|meaning\?|explain|example|huh|confus/i;
export const isConfused = (text: string) => CONFUSED.test(text);

const nextSchema = z.object({ done: z.boolean(), help: z.boolean(), question: z.string().max(320) });

/** Next interview turn: a new question, or the same question explained again when the founder didn't get it. */
export async function interviewNext(idea: Pick<Idea, "title" | "pitch">, turns: InterviewTurn[], allowed: boolean): Promise<{ done: boolean; question: string; help?: boolean }> {
  const ai = allowed && hasKey();
  const asked = questionsAsked(turns);
  const last = turns.at(-1);
  const helpsOnThis = (() => { let n = 0; for (let i = turns.length - 1; i >= 0 && !(turns[i].role === "fundi" && !turns[i].help); i--) if (turns[i].help) n++; return n; })();
  const t = idea.title;
  // Didn't get the question: explain it with an example and ask again (twice at most, then move on).
  if (asked > 0 && last?.role === "you" && isConfused(last.text) && helpsOnThis < 2) {
    const q = INTERVIEW[asked - 1];
    if (!ai) return { done: false, help: true, question: helpsOnThis ? `no worries, any short answer works, even "not sure yet". ${q.help(t)}` : q.help(t) };
  }
  if (asked >= INTERVIEW.length && !(last?.role === "you" && isConfused(last.text) && helpsOnThis < 2)) return { done: true, question: "" };
  if (!ai || asked === 0) return { done: false, question: asked === 0 ? INTERVIEW[0].ask(t) : `got it. ${INTERVIEW[asked].ask(t)}` };
  try {
    const res = await client().beta.messages.parse({
      model: MODEL, max_tokens: 2000, ...FALLBACK,
      output_config: { effort: "low", format: betaZodOutputFormat(nextSchema) },
      system: `${VOICE}\nyou are interviewing the founder of "${idea.title}" (${idea.pitch}) to draft their 12-week plan. the founder may be new to startups: use plain words, no jargon.
cover these five in order, one per turn, max 35 words each:
${INTERVIEW.map((q, i) => `${i + 1}. ${q.ask(t)} (if unclear: ${q.help(t)})`).join("\n")}
rules:
- if the founder says they don't understand, asks what you mean, or asks any question back: do NOT move on. explain the current question in simpler words with one concrete example tied to their idea, then ask it again. set help=true.
- if the last answer is too vague to plan with, ask one short follow-up about it. set help=true.
- otherwise acknowledge in 2-3 words and ask the next question. set help=false.
- the founder may write in spanish or portuguese; understand it, but answer in english.
- set done=true only when all five are answered.`,
      messages: [{ role: "user", content: turns.map((x) => `${x.role}: ${x.text}`).join("\n") + `\n\nquestions asked so far: ${asked} of 5.` }],
    });
    const out = res.parsed_output;
    if (res.stop_reason === "refusal" || !out) return { done: false, question: INTERVIEW[asked]?.ask(t) ?? "", ...(asked >= INTERVIEW.length ? { done: true } : {}) };
    if (out.done && asked < INTERVIEW.length) return { done: false, question: INTERVIEW[asked].ask(t) };
    return out;
  } catch {
    if (asked >= INTERVIEW.length) return { done: true, question: "" };
    return { done: false, question: INTERVIEW[asked].ask(t) };
  }
}

const roadmapSchema = z.object({
  milestones: z.array(z.object({ week: z.number().int(), title: z.string().max(48), outcome: z.string().max(120), owners: z.array(z.string()) })),
});

/** Drafts the 12-week plan from the idea, the team's skills and the interview. Falls back to the template. */
export async function draftRoadmapAI(idea: Pick<Idea, "title" | "pitch">, skills: Skill[], turns: InterviewTurn[], weeks: number, allowed: boolean): Promise<Milestone[]> {
  const base = draftRoadmap(skills, weeks);
  if (!allowed || !hasKey()) return base;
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

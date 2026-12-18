import type { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db } from "@/lib/data";
import { fundiLevel } from "@/lib/plans";
import { seasonWeek } from "@/lib/season";

// Ask fundi. v1 base: plain streaming answer grounded on the team's tasks.
// The fundi module adds tools (move task, propose plan) and proposals the team can apply.
export const MODEL = process.env.FUNDI_MODEL ?? "claude-sonnet-5-5";

const SYSTEM = `you are fundi, the ai team lead inside fundador. small teams of equal owners build a business in an 8-week season.
voice: lowercase, short, warm, concrete. never blame people. propose, the team approves. max 90 words.
when something slipped, offer 2-3 options (give it more time, split it, cut scope).`;

export async function POST(req: NextRequest) {
  const viewer = await db.viewer();
  if (!viewer) return new Response("unauthorized", { status: 401 });
  if (fundiLevel(viewer.plan) !== "full") return new Response("founder plan required", { status: 402 });
  const body = z.object({ ideaId: z.string(), question: z.string().min(1).max(1000) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return new Response("invalid", { status: 400 });

  const projects = await db.myProjects();
  const idea = projects.find((p) => p.id === body.data.ideaId);
  if (!idea) return new Response("not a member", { status: 403 });
  const tasks = await db.tasks(idea.id);
  const week = seasonWeek(idea.season);
  const context = `team ${idea.title}: ${idea.pitch}\nweek ${week} of 8.\nmembers: ${idea.members.map((m) => `${m.user.name} (${m.role === "idea" ? "idea" : m.skill})`).join(", ")}\ntasks:\n${tasks
    .map((t) => `- w${t.week} ${t.title} · ${t.owner?.name ?? "unassigned"} · ${t.hours}h · ${t.status}${t.late ? " · LATE" : ""}`)
    .join("\n")}`;

  const enc = new TextEncoder();
  if (!process.env.ANTHROPIC_API_KEY) {
    const canned = `leo's orders api is the only risk this week. it's one day late and blocks the farm onboarding. i'd give it two more days and move marta's review to thursday. everything else is on track.`;
    return new Response(new ReadableStream({
      async start(c) {
        for (const w of canned.split(" ")) { c.enqueue(enc.encode(w + " ")); await new Promise((r) => setTimeout(r, 35)); }
        c.close();
      },
    }), { headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const client = new Anthropic();
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 600,
    system: [{ type: "text", text: SYSTEM }, { type: "text", text: context }],
    messages: [{ role: "user", content: body.data.question }],
  });
  return new Response(new ReadableStream({
    async start(c) {
      try {
        for await (const ev of stream) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") c.enqueue(enc.encode(ev.delta.text));
        }
      } catch {
        c.enqueue(enc.encode("\n(fundi lost the thread. try again.)"));
      }
      c.close();
    },
  }), { headers: { "content-type": "text/plain; charset=utf-8" } });
}

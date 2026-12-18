import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data";
import { CAPS, projectFundi } from "@/lib/fundi/access";
import { ask } from "@/lib/fundi/ai";
import { fundiDb } from "@/lib/fundi/store";
import { fundiWeek } from "@/lib/fundi/engine";

export { MODEL } from "@/lib/fundi/ai";

// Ask fundi. Streams NDJSON lines: {t:"text",v} while fundi writes, then an optional
// {t:"proposal",v,eventId} the team can apply with one tap, then {t:"done"}.
// Access follows the project (Figma 18): full via the leader's founder plan, basic is
// limited to your own tasks and 10 asks a week.
const body = z.object({
  ideaId: z.string(),
  question: z.string().trim().min(1).max(1000),
  history: z.array(z.object({ role: z.enum(["you", "fundi"]), text: z.string().max(4000) })).max(20).default([]),
});

export async function POST(req: NextRequest) {
  const viewer = await db.viewer();
  if (!viewer) return new Response("unauthorized", { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("invalid", { status: 400 });
  const project = await fundiDb.project(parsed.data.ideaId);
  if (!project) return new Response("not a member", { status: 403 });
  const { level } = projectFundi(project.leader, viewer.plan);
  const caps = CAPS[level];
  if (!caps.ask) return new Response("plan required", { status: 402 });
  if (Number.isFinite(caps.asksPerWeek)) {
    const used = await fundiDb.asksSince(new Date(Date.now() - 7 * 864e5).toISOString());
    if (used >= caps.asksPerWeek) return new Response("weekly limit", { status: 429 });
  }
  await fundiDb.logAsk(project.idea.id);

  const week = fundiWeek(project.idea);
  const enc = new TextEncoder();
  const line = (o: unknown) => enc.encode(JSON.stringify(o) + "\n");
  return new Response(new ReadableStream({
    async start(c) {
      try {
        for await (const ev of ask(project, week, level, viewer, parsed.data.history, parsed.data.question)) {
          if (ev.t === "proposal") {
            await fundiDb.addEvents([{ ideaId: project.idea.id, userId: viewer.id, kind: "answer", title: "proposed change", body: ev.v.summary, needsAction: true, payload: { changes: ev.v.changes, rows: ev.v.rows, summary: ev.v.summary } }]);
            const latest = (await fundiDb.feed(project.idea.id)).find((e) => e.kind === "answer" && e.needsAction);
            c.enqueue(line({ ...ev, eventId: latest?.id ?? null }));
          } else c.enqueue(line(ev));
        }
      } catch {
        c.enqueue(line({ t: "error", v: "\n(fundi lost the thread. try again.)" }));
      }
      c.enqueue(line({ t: "done" }));
      c.close();
    },
  }), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}

import { db } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { calendar, vevent } from "@/lib/meetings/ics";

// One meeting as an .ics file: apple calendar, outlook desktop or anything else opens it.
export async function GET(_req: Request, ctx: RouteContext<"/api/meetings/[id]/ics">) {
  const { id } = await ctx.params;
  if (!(await db.viewer())) return new Response("unauthorized", { status: 401 });
  const m = await db.meeting(id);
  if (!m || !m.startsAt) return new Response("not found", { status: 404 });
  const ideas = await db.myProjects();
  const idea = ideas.find((i) => i.id === m.ideaId);
  if (!idea) return new Response("not a member", { status: 403 });
  const body = calendar([vevent({ ...m, projectTitle: idea.title, projectUrl: `${SITE_URL}/projects/${idea.slug}/meetings/${m.id}` })], `${m.title} · ${idea.title}`);
  return new Response(body, {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="${idea.slug}-${m.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics"` },
  });
}

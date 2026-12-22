import { db } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { calendar, vevent } from "@/lib/meetings/ics";

// Personal meetings feed (secret address). Subscribed once from google / outlook / apple calendar,
// it keeps every confirmed team meeting in sync, including moves and cancellations.
export async function GET(_req: Request, ctx: RouteContext<"/api/calendar/feed/[token]">) {
  const { token } = await ctx.params;
  const list = await db.feedMeetings(token.replace(/\.ics$/, ""));
  if (!list) return new Response("not found", { status: 404 });
  const body = calendar(list.filter((m) => m.startsAt).map((m) => vevent({ ...m, projectUrl: `${SITE_URL}/projects/${m.slug}/meetings/${m.id}` })), "fundador · team meetings");
  return new Response(body, { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "private, max-age=300" } });
}

import type { NextRequest } from "next/server";
import { runTick } from "@/lib/fundi/runner";

// Fundi's clock. Scheduled in vercel.json:
//   daily 07:00 UTC   → monday plan (on mondays), reminders, follow-ups, slip options
//   friday 17:00 UTC  → recap + check-in prompt
// Vercel sends "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set.
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorized", { status: 401 });
  const job = req.nextUrl.searchParams.get("job") === "friday" ? "friday" : "daily";
  const report = await runTick(job);
  return Response.json({ job, ...report });
}

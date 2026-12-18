import { NextResponse, type NextRequest } from "next/server";
import { expireInvites, openWave } from "@/lib/waitlist/invites";

// Admin + cron for waitlist waves. Auth: "authorization: Bearer $CRON_SECRET".
//   POST { size?: 25, force?: false }  → open the next wave and email claim links (48 h)
//   GET                                → expire invites past 48 h (run hourly from a cron)
function authorized(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  return !!secret && req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const size = Math.min(200, Math.max(1, Number(body.size) || 25));
  try {
    return NextResponse.json(await openWave(size, body.force === true));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ expired: await expireInvites() });
}

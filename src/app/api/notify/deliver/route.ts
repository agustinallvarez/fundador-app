import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { deliver } from "@/lib/notify/deliver";

// Supabase Database Webhook → POST here on every `notifications` INSERT.
// Header: x-webhook-secret: $NOTIFY_WEBHOOK_SECRET. Body: the standard webhook payload ({ record }).
function authorized(req: NextRequest) {
  const want = process.env.NOTIFY_WEBHOOK_SECRET;
  const got = req.headers.get("x-webhook-secret");
  if (!want || !got || want.length !== got.length) return false;
  return timingSafeEqual(Buffer.from(want), Buffer.from(got));
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const id = body?.record?.id ?? body?.id;
  if (typeof id !== "string") return NextResponse.json({ error: "no id" }, { status: 400 });
  return NextResponse.json(await deliver(id));
}

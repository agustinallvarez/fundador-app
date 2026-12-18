import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/lib/env";

// Stores the device token from the native shell. Sending lives in the notifications module
// (FCM HTTP v1 for Android; APNs directly or via FCM for iOS).
export async function POST(req: NextRequest) {
  const body = z.object({ token: z.string().min(10).max(4096), platform: z.enum(["ios", "android"]) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (isDemo) return NextResponse.json({ ok: true, demo: true });
  const { createClient } = await import("@/lib/supabase/server");
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { error } = await sb.from("push_tokens").upsert(
    { token: body.data.token, user_id: data.user.id, platform: body.data.platform, last_seen_at: new Date().toISOString() },
    { onConflict: "token" },
  );
  return error ? NextResponse.json({ error: "server" }, { status: 500 }) : NextResponse.json({ ok: true });
}

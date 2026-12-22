import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/env";

// Daily cron: members past their 3-day grace lose access (profiles.plan → none)
// until the card is fixed; invoice.paid brings it back. Auth: Bearer CRON_SECRET.
export async function GET(req: NextRequest) {
  if (isDemo) return NextResponse.json({ skipped: "demo" });
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await createServiceClient().rpc("billing_expire_grace");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ expired: data });
}

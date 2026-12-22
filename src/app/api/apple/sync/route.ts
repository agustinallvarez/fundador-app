import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { appleBillingConfigured, syncAppleTransaction } from "@/lib/billing/apple";
import { isDemo } from "@/lib/env";

// The iPhone app calls this after a purchase or a restore. It sends ids only; Apple tells us the rest.
export async function POST(req: NextRequest) {
  const body = z.object({ ids: z.array(z.string().regex(/^\d{1,30}$/)).min(1).max(10) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (isDemo || !appleBillingConfigured()) return NextResponse.json({ error: "not configured" }, { status: 501 });
  const { createClient } = await import("@/lib/supabase/server");
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    let ok = false;
    for (const id of body.data.ids) ok = (await syncAppleTransaction(id, data.user.id)) || ok;
    return NextResponse.json({ ok });
  } catch (e) {
    console.error("apple sync", e);
    return NextResponse.json({ error: "server" }, { status: 502 });
  }
}

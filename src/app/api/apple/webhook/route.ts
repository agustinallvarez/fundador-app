import { NextResponse, type NextRequest } from "next/server";
import { appleBillingConfigured, jwsPayload, syncAppleTransaction } from "@/lib/billing/apple";

// App Store Server Notifications v2 (App Store Connect → App Information): renewals, cancellations,
// refunds. We only read the transaction id from the body and ask Apple for the real state,
// so a forged call can't change anything. A 5xx makes Apple retry.
export async function POST(req: NextRequest) {
  if (!appleBillingConfigured()) return NextResponse.json({ error: "not configured" }, { status: 501 });
  const body = (await req.json().catch(() => null)) as { signedPayload?: unknown } | null;
  const note = typeof body?.signedPayload === "string" ? jwsPayload<{ data?: { signedTransactionInfo?: string } }>(body.signedPayload) : null;
  if (!note) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const info = note.data?.signedTransactionInfo;
  const id = info ? jwsPayload<{ originalTransactionId?: string }>(info)?.originalTransactionId : null;
  if (!id) return NextResponse.json({ received: true }); // test notifications carry no transaction
  try {
    await syncAppleTransaction(String(id), null);
  } catch (e) {
    console.error("apple webhook", e);
    return NextResponse.json({ error: "server" }, { status: 502 });
  }
  return NextResponse.json({ received: true });
}

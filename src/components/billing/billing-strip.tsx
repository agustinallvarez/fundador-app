import Link from "next/link";
import { db } from "@/lib/data";
import { daysLeft, shortDate, weekday } from "@/lib/billing";
import { isNativeApp } from "@/lib/native";

// One quiet line above the app when billing needs the member (13.04, 13.05, 13.08).
// Only the member sees it; never shown to their team.
export async function BillingStrip() {
  if (await isNativeApp()) return null;
  const b = await db.billing();
  let msg: { text: string; href: string; red?: boolean } | null = null;
  if (b.status === "past_due") {
    msg = b.tier !== "none"
      ? { text: `payment didn't go through · ${daysLeft(b.graceUntil)} days to fix it`, href: "/billing/payment-failed", red: true }
      : { text: "your plan is paused · update your card", href: "/billing/payment-failed", red: true };
  } else if (b.status === "trialing" && b.founding?.phase === "free_builder" && daysLeft(b.trialEndsAt) <= 3) {
    msg = { text: `your free months end ${shortDate(b.trialEndsAt)} · keep founder at 50%`, href: "/billing/founding" };
  } else if (b.status === "trialing" && !b.cancelAt && b.founding?.phase !== "free_builder" && daysLeft(b.trialEndsAt) <= 2) {
    msg = { text: `your trial ends ${weekday(b.trialEndsAt)}`, href: "/billing/trial-ending" };
  }
  if (!msg) return null;
  return (
    <Link href={msg.href} className={`t-label flex h-9 items-center justify-center gap-2 px-4 ${msg.red ? "bg-red-tint text-red" : "bg-cobalt-tint text-cobalt"}`}>
      <span className={`size-1.5 rounded-full ${msg.red ? "bg-red" : "bg-cobalt"}`} />{msg.text} →
    </Link>
  );
}

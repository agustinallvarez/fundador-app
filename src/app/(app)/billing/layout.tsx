import { redirect } from "next/navigation";
import Link from "next/link";
import { AppleManage } from "@/components/billing/apple-manage";
import { TopBar } from "@/components/app/top-bar";
import { db } from "@/lib/data";
import { shortDate } from "@/lib/billing";
import { isNativeApp } from "@/lib/native";

// Two stores, one plan. Web: Stripe screens. iPhone app, or a plan bought there: Apple owns the
// billing, so this is one screen with a way to Apple's own settings.
export default async function BillingLayout({ children }: LayoutProps<"/billing">) {
  const [native, b] = await Promise.all([isNativeApp(), db.billing()]);
  const apple = b.provider === "apple";
  if (!native && !apple) return children;
  if (!b.subscribedTier) redirect("/plans");
  const when = b.cancelAt ? `ends ${shortDate(b.cancelAt)}` : b.status === "trialing" ? `free until ${shortDate(b.trialEndsAt)}` : b.status === "past_due" ? "payment didn't go through" : `renews ${shortDate(b.periodEnd)}`;
  return (
    <div>
      <TopBar back="/profile" title="plan + billing" />
      <div className="mx-auto max-w-[440px] px-5 pb-10">
        <div className="rounded-card bg-cobalt-tint p-4">
          <p className="t-label text-cobalt">your plan</p>
          <p className="t-h2 mt-1">{b.subscribedTier}</p>
          <p className="t-label mt-1 text-grey">{when}</p>
        </div>
        {!apple ? (
          <p className="t-small mt-4 text-grey">this plan wasn&apos;t bought in the app. manage it where you signed up.</p>
        ) : native ? (
          <>
            <AppleManage />
            <Link href="/plans?for=change" className="mt-4 block text-center text-[14px] text-cobalt">change plan</Link>
          </>
        ) : (
          <p className="t-small mt-4 text-grey">apple bills this plan. to change or cancel it, open settings on your iphone → your name → subscriptions.</p>
        )}
      </div>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { FOUNDING_PRICE, PLANS } from "@/lib/plans";
import { money, shortDate } from "@/lib/billing";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { changePlan, startPlan } from "../actions";
import { ActionButton } from "../ui";

export const metadata = { title: "founding 100" };

// Figma 13.08: month 3 for the first 100. Free builder ends, founder is 50% for life.
// If they do nothing they stay on builder at $9: we never move anyone to a pricier plan silently.
export default async function Founding() {
  const b = await db.billing();
  if (!b.founding) redirect("/billing");
  const code = `fnd-${String(b.founding.number).padStart(4, "0")}`;
  const half = b.founding.phase === "half_founder";
  const subscribed = !!b.subscribedTier && b.status !== "canceled";

  const title = half
    ? "founder, half price, for life."
    : b.founding.phase === "free_builder"
      ? `your 3 free months end ${shortDate(b.founding.freeUntil)}.`
      : "founder is yours at half price.";
  const body = half
    ? "as one of the first 100, you keep this price as long as you stay."
    : "as one of the first 100, founder is yours at half price, for life.";
  const keep = subscribed ? changePlan.bind(null, "founder", "/billing") : startPlan.bind(null, "founder", "/discover");

  return (
    <div className="dark-surface min-h-dvh">
      <TopBar back="/billing" dark />
      <div className="mx-auto flex min-h-[calc(100dvh-56px)] max-w-[440px] flex-col px-5 pb-8">
        <Image src="/seals/seal_f100.webp" alt="founding 100 seal" width={200} height={200} className="mx-auto mt-4 rounded-full" priority />
        <Label tone="mint" className="mt-8">founding 100 · {code}</Label>
        <h1 className="t-title mt-1">{title}</h1>
        <p className="t-small mt-2 text-white/60">{body}</p>
        <div className="mt-5 flex items-center justify-between rounded-card bg-night2 p-4">
          <p className="text-[28px] font-medium tracking-tight">
            <span className="mr-2 text-[18px] text-white/40 line-through">${PLANS.founder.price}</span>{money(FOUNDING_PRICE)}
          </p>
          <p className="t-label text-mint">/mo forever</p>
        </div>
        <div className="mt-auto space-y-2.5 pt-10">
          {half ? (
            <Link href="/billing" className="inline-flex h-12 w-full items-center justify-center rounded-pill bg-mint text-[15px] font-medium text-ink">done</Link>
          ) : (
            <>
              <ActionButton action={keep} variant="mint">keep my 50%</ActionButton>
              <Link href={subscribed ? "/billing" : "/plans"} className="inline-flex h-12 w-full items-center justify-center text-[15px] font-medium text-white">
                {subscribed ? "stay on builder" : "start builder"} · ${PLANS.builder.price}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

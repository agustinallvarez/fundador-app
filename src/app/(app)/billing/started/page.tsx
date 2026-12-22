import { db } from "@/lib/data";
import { FOUNDING_PRICE, PLANS } from "@/lib/plans";
import { addDays, isPaidTier, REMIND_DAYS_BEFORE, shortDate, money } from "@/lib/billing";
import { ButtonLink } from "@/components/ui/button";
import { Phi } from "@/components/ui/phi";
import { Timeline } from "../ui";

export const metadata = { title: "you're in" };

// Figma 13.03: a reminder promise, so the first charge is never a surprise.
export default async function Started({ searchParams }: PageProps<"/billing/started">) {
  const sp = await searchParams;
  const b = await db.billing();
  const tier = isPaidTier(String(sp.tier)) ? (sp.tier as keyof typeof PLANS) : b.subscribedTier ?? "builder";
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/discover";
  const trial = b.status === "trialing" && b.trialEndsAt;
  const foundingFree = b.founding?.phase === "free_builder";

  const title = foundingFree ? "your 3 months start now." : trial ? "your 7 days start now." : `you're on ${tier}.`;
  const unlocked = PLANS[tier].canPost ? "fundi plans your first week." : "join a team, fundi plans your week.";
  const items = trial
    ? [
        { when: "today", what: `${tier} unlocked. ${unlocked}`, on: true },
        { when: shortDate(addDays(new Date(b.trialEndsAt!), -REMIND_DAYS_BEFORE)), what: `we remind you, ${REMIND_DAYS_BEFORE} days before.` },
        { when: shortDate(b.trialEndsAt), what: foundingFree ? `keep founder at ${money(FOUNDING_PRICE)}/mo for life, or builder at ${money(PLANS.builder.price)}.` : `${tier} starts at ${money(b.monthly)}/mo.` },
      ]
    : [
        { when: "today", what: `${tier} unlocked. ${unlocked}`, on: true },
        { when: shortDate(b.periodEnd), what: `next bill, ${money(b.monthly)}. cancel anytime in settings.` },
      ];
  const cta = next === "/post" ? "post my idea" : next === "/billing" ? "back to billing" : "start exploring";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-84px)] max-w-[440px] flex-col px-5 pb-8 pt-10 lg:min-h-dvh">
      <div className="flex justify-center"><Phi size={200} color="#4be3a1" /></div>
      <h1 className="t-title mt-10">{title}</h1>
      <Timeline items={items} />
      <ButtonLink href={next} className="mt-auto">{cta}</ButtonLink>
    </div>
  );
}

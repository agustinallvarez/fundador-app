import Link from "next/link";
import { db } from "@/lib/data";
import { PLANS, STUDIO_LOCK, TRIAL_DAYS, type PaidTier } from "@/lib/plans";
import { studioAccess } from "@/lib/studio";
import { addDays, checkoutTerms, monthlyFor, REMIND_DAYS_BEFORE, shortDate, money } from "@/lib/billing";
import { AvatarStack, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { PlanPicker, type PlanOption } from "./plan-picker";
import { ApplePlans } from "./apple-plans";
import { isNativeApp } from "@/lib/native";

export const metadata = { title: "plans" };

const TIERS = ["builder", "founder", "studio"] as const;

// One paywall for every entry point (Figma 13.01 + 20): onboarding, discover blur,
// join, post, projects, fundi, and "change plan" from billing.
export default async function Plans({ searchParams }: PageProps<"/plans">) {
  const sp = await searchParams;
  const reason = String(sp.for ?? "discover");
  const slug = typeof sp.idea === "string" ? sp.idea : null;
  const skill = typeof sp.skill === "string" ? sp.skill : "";
  const [viewer, b, idea, native, studio] = await Promise.all([db.viewer(), db.billing(), slug ? db.getIdea(slug) : null, isNativeApp(), studioAccess()]);

  const subscribed = !!b.subscribedTier && b.status !== "canceled";
  const isFounding = !!b.founding;
  const studioOpen = studio.unlocked || (subscribed && b.subscribedTier === "studio");
  const preselect: PaidTier = reason === "studio" && studioOpen ? "studio" : reason === "post" ? "founder" : reason === "change" && b.subscribedTier ? b.subscribedTier : "builder";
  const next = idea ? `/discover/${idea.slug}/join?skill=${skill}` : reason === "post" ? "/post" : reason === "change" ? "/billing" : "/discover";

  // a plan paid somewhere else can't be changed here
  const elsewhere = subscribed && b.provider !== (native ? "apple" : "stripe");

  const plans: PlanOption[] = TIERS.map((t) => {
    const p = PLANS[t];
    const current = subscribed && b.subscribedTier === t;
    const price = monthlyFor(t, isFounding);
    const base = { tier: t, price, was: price !== p.price ? p.price : undefined, blurb: p.blurb, features: [...p.features], current };
    if (t === "studio" && !studioOpen) {
      return { ...base, locked: "finish a project to unlock studio", cta: "", note: STUDIO_LOCK.long };
    }
    if (subscribed) {
      const up = PLANS[t].price > PLANS[b.subscribedTier!].price;
      return {
        ...base,
        cta: `switch to ${t} · ${money(price)}`,
        note: t === "studio" && b.status === "trialing"
          ? "studio has no free days: billing starts today"
          : b.status === "trialing" && !(b.founding?.phase === "free_builder" && t !== "builder")
          ? `still free until ${shortDate(b.trialEndsAt)}`
          : up ? "you pay the difference for this month" : "the change applies now, credit goes to your next bill",
      };
    }
    const terms = checkoutTerms(t, { founding: isFounding, trialUsed: b.trialUsed });
    const firstCharge = terms.trialEnd ? shortDate(terms.trialEnd) : null;
    const remind = terms.trialEnd ? shortDate(addDays(terms.trialEnd, -REMIND_DAYS_BEFORE)) : null;
    return {
      ...base,
      tag: isFounding && t === "builder" ? "3 months free" : isFounding && t === "founder" ? "50% for life" : t === "studio" ? "unlocked" : t === "founder" ? "most picked" : undefined,
      cta: terms.freeLabel ? `start ${terms.freeLabel}${idea ? " and join" : ""}` : `start ${t} · ${money(price)}/mo`,
      note: t === "studio" && studio.via
        ? `unlocked by ${studio.via.title} · billed monthly from today · cancel anytime`
        : firstCharge ? `no charge until ${firstCharge} · we remind you on ${remind}` : "billed monthly · cancel anytime",
    };
  });

  const pct = idea ? Math.round(100 / (idea.members.length + 1)) : 0;
  const head = subscribed
    ? reason === "post"
      ? { label: "posting needs founder", title: "lead your own idea.", body: `founder lets you post and lead up to 10 ideas, with the full fundi pm.${isFounding && !native ? " founding 100 pays half, for life." : ""}` }
      : { label: `your plan · ${b.subscribedTier}`, title: "change plan.", body: "switch any time. your teams, seals and parts stay." }
    : idea
      ? { label: `join ${idea.title}`, title: `join ${idea.title} as ${skill}`, body: `own ${pct}% · ${viewer?.hours ?? "6-10"} h a week · starts monday` }
      : reason === "post"
        ? { label: null, title: "post your idea on founder", body: "fundi drafts the 12 weeks, finds your team and runs it." }
        : isFounding && native
          ? { label: `founding 100 · #${String(b.founding!.number).padStart(3, "0")}`, title: "you're one of the first 100.", body: "your founding offer is in the email we sent you. claim it there before you pick a plan here." }
        : isFounding
          ? { label: `founding 100 · #${String(b.founding!.number).padStart(3, "0")}`, title: "pick how you'll build.", body: "as one of the first 100, builder is free for 3 months and founder is half price, for life." }
          : { label: `${TRIAL_DAYS} days free · then monthly`, title: "pick how you'll build.", body: "fundador is a paid community, so every team is serious. try it 7 days." };

  const studioHead = reason === "studio" && !subscribed && !native
    ? studioOpen
      ? { label: "studio · unlocked", title: "you finished a project.", body: `studio is open to you now: 2 mentorships a month, unlimited ideas and fundi pm on every team. ${money(PLANS.studio.price)} a month, no free trial.` }
      : { label: "studio · locked", title: "studio is earned.", body: STUDIO_LOCK.long }
    : null;
  const top = studioHead ?? head;

  const skipHref = reason === "change" ? "/billing" : reason === "studio" ? "/projects" : idea ? `/discover/${idea.slug}` : "/discover";

  return (
    <div>
      <div className="lg:hidden"><TopBar back={skipHref} close={reason !== "change"} /></div>
      <div className="mx-auto max-w-[440px] px-5 pb-10 lg:mx-0 lg:max-w-[920px] lg:px-10 lg:pt-10">
        {sp.error === "stripe" && (
          <p className="t-small mb-4 rounded-card bg-red-tint p-3 text-red">payments aren&apos;t switched on yet. add the stripe keys to .env (see README).</p>
        )}
        {sp.error === "studio" && (
          <p className="t-small mb-4 rounded-card bg-fog p-3">studio opens once you finish a project on fundador. pick builder or founder for now.</p>
        )}
        {top.label && <Label tone="cobalt">{top.label}</Label>}
        <h1 className="t-title mt-1 lg:t-display">{top.title}</h1>
        <p className="t-small mt-2 text-grey">{top.body}</p>
        {idea && <div className="mt-3"><AvatarStack people={idea.members.map((m) => m.user)} size={30} openSpots={1} /></div>}

        {elsewhere ? (
          <p className="t-small mt-6 rounded-card bg-fog p-4">{native ? "this plan wasn't bought in the app. manage it where you signed up." : "apple bills your plan. change or cancel it in settings on your iphone → your name → subscriptions."}</p>
        ) : native ? (
          <ApplePlans
            plans={(["builder", "founder"] as const).map((t) => ({ tier: t, blurb: PLANS[t].blurb, features: [...PLANS[t].features], current: subscribed && b.subscribedTier === t }))}
            preselect={preselect === "builder" ? "builder" : "founder"} userId={viewer!.id} next={next}
          />
        ) : (
          <PlanPicker plans={plans} preselect={preselect} next={next} />
        )}

        <Link href={skipHref} className="mt-4 block text-center text-[14px] text-cobalt">
          {reason === "onboarding" ? "look around first" : reason === "change" ? "keep my plan" : "not now"}
        </Link>
        {b.testMode && !native && <p className="t-label mt-6 text-center text-grey/70">test mode · no real charges</p>}
      </div>
    </div>
  );
}

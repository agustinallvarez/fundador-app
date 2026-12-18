import Link from "next/link";
import { db } from "@/lib/data";
import { FOUNDING_PRICE, PLANS, TRIAL_DAYS, type PaidTier } from "@/lib/plans";
import { AvatarStack, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { PlanPicker } from "./plan-picker";
import { WebBilling } from "./web-billing";
import { isNativeApp, nativeCanLinkToWebCheckout } from "@/lib/native";
import { SITE_URL } from "@/lib/env";

export const metadata = { title: "plans" };

// One paywall for every entry point (Figma 20): onboarding, discover blur, join, post, fundi.
export default async function Plans({ searchParams }: PageProps<"/plans">) {
  const sp = await searchParams;
  const reason = String(sp.for ?? "discover");
  const slug = typeof sp.idea === "string" ? sp.idea : null;
  const skill = typeof sp.skill === "string" ? sp.skill : "";
  const [viewer, idea] = await Promise.all([db.viewer(), slug ? db.getIdea(slug) : null]);
  const native = await isNativeApp();
  const preselect: PaidTier = reason === "post" ? "founder" : "builder";
  const next = idea ? `/discover/${idea.slug}/join?skill=${skill}` : reason === "post" ? "/post" : reason === "onboarding" ? "/discover" : "/discover";

  const head = idea
    ? { label: null, title: `join ${idea.title} as ${skill}`, body: `own ${Math.round(100 / (idea.members.length + 1))}% · ${viewer?.hours ?? "6-10"} h a week · starts monday` }
    : reason === "post"
      ? { label: null, title: "post your idea on founder", body: "fundi drafts the 8 weeks, finds your team and runs it." }
      : { label: `${TRIAL_DAYS} days free · then monthly`, title: "pick how you'll build.", body: "fundador is a paid community, so every team is serious. try it 7 days." };

  return (
    <div>
      <div className="lg:hidden"><TopBar back={idea ? `/discover/${idea.slug}` : "/discover"} close /></div>
      <div className="mx-auto max-w-[440px] px-5 pb-10 lg:mx-0 lg:max-w-[920px] lg:px-10 lg:pt-10">
        {head.label && <Label tone="cobalt">{head.label}</Label>}
        <h1 className="t-title mt-1 lg:t-display">{head.title}</h1>
        <p className="t-small mt-2 text-grey">{head.body}</p>
        {idea && <div className="mt-3"><AvatarStack people={idea.members.map((m) => m.user)} size={30} openSpots={1} /></div>}

        {native ? (
          <WebBilling canLink={nativeCanLinkToWebCheckout} webUrl={`${SITE_URL}/plans?for=${reason}`} />
        ) : (<>
        <PlanPicker
          plans={(["builder", "founder", "studio"] as const).map((t) => ({ tier: t, price: PLANS[t].price, blurb: PLANS[t].blurb, features: [...PLANS[t].features] }))}
          preselect={preselect}
          next={next}
          cta={idea ? "start 7 days free and join" : "start 7 days free"}
        />

        {viewer?.foundingNumber && reason === "post" && (
          <p className="t-label mt-3 text-center text-cobalt">founding 100: ${FOUNDING_PRICE}/mo for life</p>
        )}
        <p className="t-label mt-3 text-center text-grey">no charge until day 7 · cancel anytime</p>
        </>)}
        <Link href={reason === "onboarding" ? "/discover" : idea ? `/discover/${idea.slug}` : "/discover"} className="mt-4 block text-center text-[14px] text-cobalt">
          {reason === "onboarding" ? "look around first" : "not now"}
        </Link>
      </div>
    </div>
  );
}

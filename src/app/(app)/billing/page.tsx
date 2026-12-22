import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { activeProjectCap, PLANS } from "@/lib/plans";
import { daysLeft, shortDate, money } from "@/lib/billing";
import { DEMO_SCENARIOS } from "@/lib/billing/demo";
import { isDemo } from "@/lib/env";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { demoScenario, demoStudio, openPortal, resumePlan } from "./actions";
import { Row } from "./ui";

export const metadata = { title: "plan + billing" };

// Figma 13.06: plan, card, invoices, email and cancel in one place.
export default async function Billing({ searchParams }: PageProps<"/billing">) {
  const sp = await searchParams;
  const [viewer, b, projects] = await Promise.all([db.viewer(), db.billing({ details: true }), db.myProjects()]);
  if (!b.subscribedTier && !isDemo) redirect("/plans");

  const tier = b.subscribedTier;
  const live = projects.filter((p) => p.status !== "launched");
  const leading = live.filter((p) => p.owner.id === viewer!.id).length;
  const cap = tier ? PLANS[tier].activeProjects : activeProjectCap(b.tier);
  const red = b.status === "past_due";

  const line = !tier
    ? "no plan · pick one to join a team"
    : red
      ? b.tier === "none" ? "paused · update your card" : `payment failed · ${daysLeft(b.graceUntil)} days of grace`
      : b.cancelAt
        ? `${money(b.monthly)}/mo · ends ${shortDate(b.cancelAt)}`
        : b.status === "trialing"
          ? b.founding?.phase === "free_builder" ? `free until ${shortDate(b.trialEndsAt)} · founding 100` : `trial · first bill ${shortDate(b.trialEndsAt)}`
          : `${money(b.monthly)}/mo · next bill ${shortDate(b.periodEnd)}`;

  return (
    <div>
      <TopBar back="/profile" title="plan + billing" />
      <div className="mx-auto max-w-[480px] px-5 pb-12">
        {sp.canceled && b.cancelAt && (
          <p className="t-small mb-3 rounded-card bg-fog p-3">done. you keep everything until {shortDate(b.cancelAt)}.</p>
        )}
        <div className={`rounded-card p-4 ${red ? "bg-red-tint" : "bg-cobalt-tint"}`}>
          <Label tone={red ? "red" : "cobalt"}>your plan</Label>
          <p className="t-h2 mt-1">{tier ?? "none"}</p>
          <p className={`t-label mt-1 ${red ? "text-red" : "text-grey"}`}>{line}</p>
          {tier && (
            <p className="t-label mt-2 text-cobalt">
              {PLANS[tier].canPost ? `leading ${leading} of ${cap === Infinity ? "unlimited" : cap} projects` : `${live.length} of ${cap} teams`}
            </p>
          )}
        </div>

        <div className="mt-4 divide-y divide-line border-b border-line">
          {tier ? <Row title="change plan" sub="builder · founder · studio" href="/plans?for=change" /> : <Row title="pick a plan" sub="7 days free" href="/plans" />}
          {b.founding && (
            <Row title={`founding 100 · #${String(b.founding.number).padStart(3, "0")}`} sub={b.founding.phase === "half_founder" ? "founder at 50%, for life" : "founder at 50% for life, ready when you are"} href="/billing/founding" />
          )}
          {red && <Row title="fix payment" sub={`your bank declined ${money(b.monthly)}`} href="/billing/payment-failed" />}
          {tier && (
            <>
              <Row title="payment method" sub={b.paymentMethod ?? "add a card"} action={openPortal.bind(null, "card", "/billing")} />
              <Row title="invoices" sub={`${b.invoices} receipt${b.invoices === 1 ? "" : "s"}`} action={openPortal.bind(null, "invoices", "/billing")} />
              <Row title="billing email" sub={b.email} action={openPortal.bind(null, "home", "/billing")} />
            </>
          )}
        </div>

        {tier && b.status !== "canceled" && (
          <div className="mt-2">
            {b.cancelAt ? <Row title={`resume ${tier}`} tone="cobalt" action={resumePlan} /> : <Row title="cancel plan" tone="red" href="/billing/cancel" />}
          </div>
        )}
        {b.testMode && <p className="t-label mt-6 text-grey/70">test mode · no real charges</p>}

        {isDemo && (
          <div className="mt-10 rounded-card border border-dashed border-line p-4">
            <Label>demo · jump to a billing state</Label>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DEMO_SCENARIOS.map((s) => (
                <form key={s} action={demoScenario.bind(null, s)}>
                  <button className="t-label rounded-pill bg-fog px-2.5 py-1.5 hover:bg-line">{s}</button>
                </form>
              ))}
            </div>
            <Label className="mt-4 block">demo · studio (needs a finished project)</Label>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(["locked", "unlocked"] as const).map((s) => (
                <form key={s} action={demoStudio.bind(null, s)}>
                  <button className="t-label rounded-pill bg-fog px-2.5 py-1.5 hover:bg-line">studio {s}</button>
                </form>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { startTrial } from "@/app/actions";
import { Button } from "@/components/ui/button";
import type { PaidTier } from "@/lib/plans";
import { money } from "@/lib/billing/rules";

export type PlanOption = {
  tier: PaidTier;
  price: number;
  was?: number; // struck-through price (founding 50%)
  blurb: string;
  features: string[];
  tag?: string;
  cta: string;
  note: string;
  current?: boolean;
  /** studio before you've finished a project: shown, can't be picked yet */
  locked?: string;
};

// Figma 13.01 / 20.01–20.04: one card list, one button. Copy changes per selected plan.
export function PlanPicker({ plans, preselect, next }: { plans: PlanOption[]; preselect: PaidTier; next: string }) {
  const [tier, setTier] = useState<PaidTier>(preselect);
  const [pending, start] = useTransition();
  const sel = plans.find((p) => p.tier === tier) ?? plans[0];
  return (
    <>
      <div className="mt-6 space-y-2.5 lg:grid lg:grid-cols-3 lg:gap-3 lg:space-y-0" role="radiogroup" aria-label="plans">
        {plans.map((p) => (
          <button
            key={p.tier}
            role="radio"
            aria-checked={tier === p.tier}
            onClick={() => setTier(p.tier)}
            className={clsx("flex w-full items-center rounded-card border p-4 text-left transition-colors lg:flex-col lg:items-start lg:p-6", tier === p.tier ? "border-cobalt bg-white ring-1 ring-cobalt" : "border-line hover:border-ink/25")}
          >
            <div className="flex-1 lg:flex-none">
              <p className="text-[15px] font-medium">
                {p.tier}
                {p.current && <span className="t-label ml-2 rounded-pill bg-fog px-2 py-0.5 text-grey">your plan</span>}
                {!p.current && p.locked && <span className="t-label ml-2 inline-flex items-center gap-1 rounded-pill bg-fog px-2 py-0.5 text-grey"><LockIcon />locked</span>}
                {!p.current && !p.locked && p.tag && <span className="t-label ml-2 rounded-pill bg-cobalt-tint px-2 py-0.5 text-cobalt">{p.tag}</span>}
              </p>
              <p className="t-label mt-0.5 text-grey lg:min-h-[30px]">{p.blurb}</p>
            </div>
            <p className={clsx("text-right text-[22px] font-medium tracking-tight lg:mt-5 lg:text-left lg:text-[40px]", p.locked && "text-grey")}>
              {p.was && <span className="t-label mr-1.5 text-grey line-through">${p.was}</span>}
              {money(p.price)}<span className="t-label ml-1 text-grey">/mo</span>
            </p>
            {/* desktop (Figma 19.03): each card lists its own features */}
            <ul className="t-small mt-4 hidden space-y-1.5 text-grey lg:block">{p.features.map((f) => <li key={f} className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-cobalt" />{f}</li>)}</ul>
          </button>
        ))}
      </div>
      <ul className="t-small mt-4 space-y-1 text-grey lg:hidden">
        {sel.features.map((f) => <li key={f}>· {f}</li>)}
      </ul>
      <Button className="mt-6 lg:mx-auto lg:flex lg:max-w-[360px]" disabled={pending || sel.current || !!sel.locked} onClick={() => start(() => startTrial(sel.tier, next))}>
        {pending ? "one sec…" : sel.current ? "this is your plan" : sel.locked ? sel.locked : sel.cta}
      </Button>
      <p className="t-label mt-3 text-center text-grey">{sel.note}</p>
    </>
  );
}

function LockIcon() {
  return (
    <svg width="9" height="10" viewBox="0 0 9 10" fill="none" aria-hidden="true">
      <rect x="0.5" y="4.5" width="8" height="5" rx="1.2" stroke="currentColor" />
      <path d="M2.3 4.5V3a2.2 2.2 0 0 1 4.4 0v1.5" stroke="currentColor" />
    </svg>
  );
}

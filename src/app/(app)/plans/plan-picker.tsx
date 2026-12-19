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
};

// Figma 13.01 / 20.01–20.04: one card list, one button. Copy changes per selected plan.
export function PlanPicker({ plans, preselect, next }: { plans: PlanOption[]; preselect: PaidTier; next: string }) {
  const [tier, setTier] = useState<PaidTier>(preselect);
  const [pending, start] = useTransition();
  const sel = plans.find((p) => p.tier === tier) ?? plans[0];
  return (
    <>
      <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="plans">
        {plans.map((p) => (
          <button
            key={p.tier}
            role="radio"
            aria-checked={tier === p.tier}
            onClick={() => setTier(p.tier)}
            className={clsx("flex w-full items-center rounded-card border p-4 text-left transition-colors", tier === p.tier ? "border-cobalt bg-white ring-1 ring-cobalt" : "border-line hover:border-ink/25")}
          >
            <div className="flex-1">
              <p className="text-[15px] font-medium">
                {p.tier}
                {p.current && <span className="t-label ml-2 rounded-pill bg-fog px-2 py-0.5 text-grey">your plan</span>}
                {!p.current && p.tag && <span className="t-label ml-2 rounded-pill bg-cobalt-tint px-2 py-0.5 text-cobalt">{p.tag}</span>}
              </p>
              <p className="t-label mt-0.5 text-grey">{p.blurb}</p>
            </div>
            <p className="text-right text-[22px] font-medium tracking-tight">
              {p.was && <span className="t-label mr-1.5 text-grey line-through">${p.was}</span>}
              {money(p.price)}<span className="t-label ml-1 text-grey">/mo</span>
            </p>
          </button>
        ))}
      </div>
      <ul className="t-small mt-4 space-y-1 text-grey">
        {sel.features.map((f) => <li key={f}>· {f}</li>)}
      </ul>
      <Button className="mt-6" disabled={pending || sel.current} onClick={() => start(() => startTrial(sel.tier, next))}>
        {pending ? "one sec…" : sel.current ? "this is your plan" : sel.cta}
      </Button>
      <p className="t-label mt-3 text-center text-grey">{sel.note}</p>
    </>
  );
}

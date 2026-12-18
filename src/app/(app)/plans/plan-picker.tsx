"use client";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { startTrial } from "@/app/actions";
import { Button } from "@/components/ui/button";
import type { PaidTier } from "@/lib/plans";

type Plan = { tier: PaidTier; price: number; blurb: string; features: string[] };

export function PlanPicker({ plans, preselect, next, cta }: { plans: Plan[]; preselect: PaidTier; next: string; cta: string }) {
  const [tier, setTier] = useState<PaidTier>(preselect);
  const [pending, start] = useTransition();
  return (
    <>
      <div className="mt-6 space-y-2.5 lg:grid lg:grid-cols-3 lg:gap-3 lg:space-y-0" role="radiogroup">
        {plans.map((p) => (
          <button
            key={p.tier}
            role="radio"
            aria-checked={tier === p.tier}
            onClick={() => setTier(p.tier)}
            className={clsx("flex w-full items-center rounded-card border p-4 text-left transition-colors lg:flex-col lg:items-start lg:p-6", tier === p.tier ? "border-cobalt bg-white ring-1 ring-cobalt" : "border-line hover:border-ink/25")}
          >
            <div className="flex-1 lg:flex-none">
              <p className="text-[15px] font-medium">{p.tier}{p.tier === "founder" && <span className="t-label ml-2 text-cobalt">most picked</span>}</p>
              <p className="t-label mt-0.5 text-grey lg:min-h-[30px]">{p.blurb}</p>
            </div>
            <p className="text-[22px] font-medium tracking-tight lg:mt-5 lg:text-[40px]">${p.price}<span className="t-label ml-1 text-grey">/mo</span></p>
            {/* desktop (Figma 19.03): each card lists its own features */}
            <ul className="t-small mt-4 hidden space-y-1.5 text-grey lg:block">{p.features.map((f) => <li key={f} className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-cobalt" />{f}</li>)}</ul>
          </button>
        ))}
      </div>
      <ul className="t-small mt-4 space-y-1 text-grey lg:hidden">
        {plans.find((p) => p.tier === tier)!.features.map((f) => <li key={f}>· {f}</li>)}
      </ul>
      <Button className="mt-6 lg:mx-auto lg:flex lg:max-w-[360px]" disabled={pending} onClick={() => start(() => startTrial(tier, next))}>
        {pending ? "starting…" : cta}
      </Button>
    </>
  );
}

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
      <div className="mt-6 space-y-2.5" role="radiogroup">
        {plans.map((p) => (
          <button
            key={p.tier}
            role="radio"
            aria-checked={tier === p.tier}
            onClick={() => setTier(p.tier)}
            className={clsx("flex w-full items-center rounded-card border p-4 text-left transition-colors", tier === p.tier ? "border-cobalt bg-white ring-1 ring-cobalt" : "border-line hover:border-ink/25")}
          >
            <div className="flex-1">
              <p className="text-[15px] font-medium">{p.tier}{p.tier === "founder" && <span className="t-label ml-2 text-cobalt">most picked</span>}</p>
              <p className="t-label mt-0.5 text-grey">{p.blurb}</p>
            </div>
            <p className="text-[22px] font-medium tracking-tight">${p.price}<span className="t-label ml-1 text-grey">/mo</span></p>
          </button>
        ))}
      </div>
      <ul className="t-small mt-4 space-y-1 text-grey">
        {plans.find((p) => p.tier === tier)!.features.map((f) => <li key={f}>· {f}</li>)}
      </ul>
      <Button className="mt-6" disabled={pending} onClick={() => start(() => startTrial(tier, next))}>
        {pending ? "starting…" : cta}
      </Button>
    </>
  );
}

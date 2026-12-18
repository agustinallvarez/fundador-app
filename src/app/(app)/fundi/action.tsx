"use client";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { resolveFundi } from "@/app/actions";
import type { FundiEvent } from "@/lib/types";

type Option = { id: string; title: string; body: string };

/** Approve a plan, or pick one of fundi's options when something slips (Figma 05.02 / 05.04). */
export function FundiAction({ event }: { event: FundiEvent }) {
  const options = (event.payload?.options as Option[] | undefined) ?? [];
  const [pick, setPick] = useState(options[0]?.id);
  const [pending, start] = useTransition();
  if (!options.length) {
    return (
      <button disabled={pending} onClick={() => start(() => resolveFundi(event.id))} className="mt-4 h-10 rounded-pill bg-mint px-5 text-[14px] font-medium text-ink">
        {event.kind === "plan" ? "approve plan" : "got it"}
      </button>
    );
  }
  return (
    <div className="mt-3 space-y-2">
      {options.map((o) => (
        <button key={o.id} onClick={() => setPick(o.id)} className={clsx("block w-full rounded-[12px] border p-3 text-left", pick === o.id ? "border-cobalt bg-cobalt/15" : "border-white/10")}>
          <p className="text-[14px]">{o.title}</p>
          <p className="t-small text-white/55">{o.body}</p>
        </button>
      ))}
      <button disabled={pending} onClick={() => start(() => resolveFundi(event.id, pick))} className="mt-1 h-10 w-full rounded-pill bg-mint text-[14px] font-medium text-ink">send to the team</button>
    </div>
  );
}

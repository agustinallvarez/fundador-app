"use client";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { answerFundi, dismissFundi } from "./actions";
import type { FundiEvent } from "@/lib/types";

type Option = { id: string; title: string; body: string };
type Row = { label: string; from: string; to: string };

/** Inline answers on a fundi card: follow-up choices, a proposed change, or "got it". */
export function FundiAction({ event }: { event: FundiEvent }) {
  const options = (event.payload?.options as Option[] | undefined) ?? [];
  const rows = (event.payload?.rows as Row[] | undefined) ?? [];
  const [pick, setPick] = useState(options[0]?.id);
  const [pending, start] = useTransition();

  if (event.kind === "answer") {
    return (
      <div className="mt-3">
        {!!rows.length && <ChangeRows rows={rows} />}
        <div className="mt-3 flex gap-2">
          <button disabled={pending} onClick={() => start(() => answerFundi(event.id))} className="h-10 rounded-pill bg-mint px-5 text-[14px] font-medium text-ink">apply change</button>
          <button disabled={pending} onClick={() => start(() => dismissFundi(event.id))} className="h-10 rounded-pill bg-white/5 px-5 text-[14px]">keep it</button>
        </div>
      </div>
    );
  }
  if (!options.length) {
    return (
      <button disabled={pending} onClick={() => start(() => answerFundi(event.id))} className="mt-4 h-10 rounded-pill bg-mint px-5 text-[14px] font-medium text-ink">
        {event.kind === "plan" ? "approve plan" : "got it"}
      </button>
    );
  }
  if (options.length <= 3 && event.kind === "follow_up") {
    return (
      <div className="mt-4 flex flex-wrap gap-2">
        {options.map((o, i) => (
          <button key={o.id} disabled={pending} onClick={() => start(() => answerFundi(event.id, o.id))} className={clsx("h-10 rounded-pill px-4 text-[14px]", i === 0 ? "bg-mint font-medium text-ink" : "bg-white/5")}>{o.title}</button>
        ))}
      </div>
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
      <button disabled={pending} onClick={() => start(() => answerFundi(event.id, pick))} className="mt-1 h-10 w-full rounded-pill bg-mint text-[14px] font-medium text-ink">send to the team</button>
    </div>
  );
}

export function ChangeRows({ rows }: { rows: Row[] }) {
  return (
    <div className="rounded-[12px] bg-black/30 p-3">
      <p className="t-label text-mint">proposed change</p>
      {rows.map((r, i) => (
        <p key={i} className="mt-2 flex justify-between gap-3 text-[13px]"><span>{r.label}</span><span className="t-label text-white/50">{r.from} → {r.to}</span></p>
      ))}
    </div>
  );
}

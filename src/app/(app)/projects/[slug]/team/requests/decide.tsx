"use client";
import { useState, useTransition } from "react";
import { decideApplicant } from "../../../actions";

export function Decide({ slug, id }: { slug: string; id: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const act = (accept: boolean) => start(async () => {
    const r = await decideApplicant(slug, id, accept);
    if (!r.ok) setMsg(r.reason === "spot_taken" ? "that spot was just filled." : "only the leader can answer.");
  });
  return (
    <>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button disabled={pending} onClick={() => act(true)} className="h-9 rounded-pill bg-cobalt text-[13px] font-medium text-white">accept</button>
        <button disabled={pending} onClick={() => act(false)} className="h-9 rounded-pill border border-line text-[13px]">pass</button>
      </div>
      {msg && <p className="t-label mt-2 text-red">{msg}</p>}
    </>
  );
}

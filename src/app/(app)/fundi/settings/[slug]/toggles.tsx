"use client";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import type { FundiSettings } from "@/lib/fundi/types";
import { saveFundiSettings } from "../../actions";

const ROWS: { key: keyof FundiSettings; title: string; body?: string }[] = [
  { key: "mondayPlan", title: "monday plan", body: "8:00 for the whole team" },
  { key: "fridayRecap", title: "friday recap", body: "shared with everyone" },
  { key: "checkinsInChat", title: "check-ins in team chat" },
];

export function FundiToggles({ ideaId, initial, editable }: { ideaId: string; initial: FundiSettings; editable: boolean }) {
  const [s, setS] = useState(initial);
  const [, start] = useTransition();
  function flip(k: keyof FundiSettings) {
    if (!editable) return;
    const next = { ...s, [k]: !s[k] };
    setS(next);
    start(async () => { await saveFundiSettings(ideaId, next); });
  }
  return (
    <div>
      {ROWS.map((r) => (
        <div key={r.key} className="flex items-center justify-between border-b border-line py-4">
          <div><p className="text-[15px]">{r.title}</p>{r.body && <p className="t-small text-grey">{r.body}</p>}</div>
          <button role="switch" aria-checked={s[r.key]} aria-label={r.title} disabled={!editable} onClick={() => flip(r.key)}
            className={clsx("relative h-7 w-12 rounded-full transition-colors disabled:opacity-60", s[r.key] ? "bg-cobalt" : "bg-line")}>
            <span className={clsx("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all", s[r.key] ? "left-[22px]" : "left-0.5")} />
          </button>
        </div>
      ))}
    </div>
  );
}

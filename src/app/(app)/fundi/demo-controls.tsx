"use client";
import { useTransition } from "react";
import { runFundiNow, setDemoLeaderPlan } from "./actions";

/** Demo only: drive fundi's clock and the leader's plan from the screen. */
export function DemoControls() {
  const [pending, start] = useTransition();
  const btn = "t-label rounded-pill border border-white/15 px-2.5 py-1.5 text-white/60 disabled:opacity-40";
  return (
    <div className="mt-8 border-t border-white/10 pt-4">
      <p className="t-label text-white/30">demo · fundi&apos;s clock</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button disabled={pending} className={btn} onClick={() => start(() => runFundiNow("daily"))}>run daily check</button>
        <button disabled={pending} className={btn} onClick={() => start(() => runFundiNow("friday"))}>run friday recap</button>
        <button disabled={pending} className={btn} onClick={() => start(() => setDemoLeaderPlan("none"))}>leader plan ended</button>
        <button disabled={pending} className={btn} onClick={() => start(() => setDemoLeaderPlan("founder"))}>leader on founder</button>
      </div>
    </div>
  );
}

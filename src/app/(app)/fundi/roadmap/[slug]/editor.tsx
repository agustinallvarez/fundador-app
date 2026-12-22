"use client";
import { useState, useTransition } from "react";
import type { Milestone } from "@/lib/fundi/types";
import { approveRoadmap } from "../../actions";

/** The leader edits fundi's draft inline, then approves it (the team is told in the chat). */
export function RoadmapEditor({ slug, milestones }: { slug: string; milestones: Milestone[] }) {
  const [list, setList] = useState(milestones);
  const [pending, start] = useTransition();
  const set = (i: number, k: "title" | "outcome", v: string) => setList((l) => l.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  return (
    <>
      <ol className="mt-6">
        {list.map((m, i) => (
          <li key={m.week} className="grid grid-cols-[44px_1fr] gap-2 border-t border-white/10 py-3">
            <span className="t-label pt-2 text-white/50">w{String(m.week).padStart(2, "0")}</span>
            <span className="space-y-1">
              <input value={m.title} onChange={(e) => set(i, "title", e.target.value)} maxLength={48} aria-label={`week ${m.week} milestone`} className="w-full rounded-[8px] bg-transparent px-1 py-1 text-[14px] outline-none focus:bg-night2" />
              <input value={m.outcome} onChange={(e) => set(i, "outcome", e.target.value)} maxLength={120} aria-label={`week ${m.week} outcome`} className="t-small w-full rounded-[8px] bg-transparent px-1 py-0.5 text-white/55 outline-none focus:bg-night2" />
              <span className="t-label block px-1 text-white/30">{m.owners.join(" · ")}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="sticky bottom-[max(84px,calc(60px+env(safe-area-inset-bottom)))] bg-night pb-3 pt-4 lg:bottom-0">
        <button disabled={pending} onClick={() => start(() => approveRoadmap(slug, list))} className="h-12 w-full rounded-pill bg-mint text-[15px] font-medium text-ink disabled:opacity-40">{pending ? "saving…" : "approve plan"}</button>
      </div>
    </>
  );
}

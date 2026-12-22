"use client";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { bookDemoSlot } from "../../actions";
import type { DemoSlot } from "@/lib/projects/types";
import { Button } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";

export function SlotPicker({ slug, ideaId, slots, mine, locked }: { slug: string; ideaId: string; slots: DemoSlot[]; mine: string | null; locked: boolean }) {
  const [pick, setPick] = useState<string | null>(mine);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <div className="mt-5 space-y-2">
        {slots.map((s) => {
          const ours = s.ideaId === ideaId;
          const taken = !!s.ideaId && !ours;
          const on = pick === s.time;
          return (
            <button key={s.time} type="button" disabled={taken || locked} onClick={() => setPick(s.time)}
              className={clsx("flex h-12 w-full items-center gap-4 rounded-[12px] border px-4 text-left",
                on ? "border-cobalt bg-cobalt-tint" : taken ? "border-transparent bg-fog" : "border-line")}>
              <span className={clsx("text-[16px] tabular-nums", taken ? "text-grey" : on ? "text-cobalt" : "")}>{s.time}</span>
              <span className={clsx("t-label flex-1", on ? "text-cobalt" : "text-grey")}>{on ? "you" : taken ? `${s.ideaTitle} · taken` : "open"}</span>
              {on && <span className="grid size-5 place-items-center rounded-full bg-cobalt text-white"><IconCheck size={10} /></span>}
            </button>
          );
        })}
      </div>
      {locked && <p className="t-small mt-4 text-grey">slots are locked after week 14. tell your leader if something changed.</p>}
      {error && <p className="t-small mt-4 text-center text-red">{error}</p>}
      <Button className="mt-6" disabled={!pick || pick === mine || pending || locked}
        onClick={() => start(async () => {
          const res = await bookDemoSlot(slug, pick!);
          if (res && !res.ok) setError(res.reason === "taken" ? "another team just took it. pick another one." : "slots are locked now.");
        })}>
        {pending ? "booking…" : pick ? `confirm ${pick}` : "pick a slot"}
      </Button>
    </>
  );
}

"use client";
import { useState } from "react";
import { clsx } from "clsx";
import { IconCheck } from "@/components/ui/icons";
import { AnswerButton } from "../../approve-button";

type Option = { id: string; title: string; body: string };

export function SlipPicker({ eventId, options, owner, back, open }: { eventId: string; options: Option[]; owner: string; back: string; open: boolean }) {
  const [pick, setPick] = useState(options[0]?.id);
  return (
    <>
      <div className="mt-6 space-y-2.5">
        {options.map((o) => (
          <button key={o.id} disabled={!open} onClick={() => setPick(o.id)} className={clsx("flex w-full items-start justify-between gap-3 rounded-card border p-4 text-left", pick === o.id ? "border-cobalt bg-cobalt/15" : "border-transparent bg-night2")}>
            <span><span className="block text-[15px]">{o.title}</span><span className="t-small mt-1 block text-white/55">{o.body}</span></span>
            <span className={clsx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border", pick === o.id ? "border-cobalt bg-cobalt" : "border-white/25")}>{pick === o.id && <IconCheck size={11} />}</span>
          </button>
        ))}
      </div>
      <p className="t-small mt-4 text-white/45">{owner} picks. the team sees the change, not the reason.</p>
      <div className="mt-8">{open ? <AnswerButton eventId={eventId} choice={pick} back={back}>send to {owner}</AnswerButton> : <p className="t-label text-center text-mint">sorted</p>}</div>
    </>
  );
}

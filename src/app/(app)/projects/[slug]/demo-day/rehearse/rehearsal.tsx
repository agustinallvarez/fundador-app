"use client";
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { FundiNote } from "@/components/ui/fundi-note";
import { IconCheck } from "@/components/ui/icons";

// The 5-minute demo structure fundi coaches every team on.
const PARTS = [
  { title: "the problem", from: 0, to: 40 },
  { title: "live product", from: 40, to: 180 },
  { title: "first users", from: 180, to: 255 },
  { title: "the ask", from: 255, to: 300 },
];
const LIMIT = 300;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Rehearsal({ title }: { title: string }) {
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState<number[]>([]);
  const started = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    started.current = Date.now() - t * 1000;
    const id = setInterval(() => {
      const next = (Date.now() - started.current) / 1000;
      setT(Math.min(next, LIMIT + 60));
    }, 250);
    return () => clearInterval(id);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => {
    setRunning(false);
    setRuns((r) => [...r, t]);
  };
  const last = runs.at(-1);
  const notes = last === undefined ? [] : [
    last > LIMIT ? `you went ${mmss(last - LIMIT)} over. cut the problem to one sentence.` : `you finished in ${mmss(last)}. keep it under 5:00 on the day.`,
    last < 40 ? "you stopped before the product. show it live, even if it's rough." : "say one real number out loud: users, orders or revenue.",
  ];

  return (
    <div className="px-5 pb-10 lg:px-10">
      <p className="t-label text-mint">{title} · run {runs.length + (running ? 1 : 0) || 1} of 3</p>
      <p className="mt-6 text-center text-[88px] font-medium leading-none tracking-[-0.06em] tabular-nums">{mmss(t).padStart(5, "0")}</p>
      <p className="t-label mt-2 text-center text-white/50">of 5:00</p>
      <div className="mt-6 flex gap-1">
        {PARTS.map((p) => (
          <span key={p.title} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full bg-mint" style={{ width: `${Math.max(0, Math.min(1, (t - p.from) / (p.to - p.from))) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className="mt-6">
        {PARTS.map((p) => {
          const done = t >= p.to;
          return (
            <div key={p.title} className="flex items-center gap-3 border-b border-white/10 py-3">
              <span className={clsx("grid size-5 place-items-center rounded-full border", done ? "border-mint bg-mint text-ink" : "border-white/30")}>{done && <IconCheck size={10} />}</span>
              <span className="flex-1 text-[14px]">{p.title}</span>
              <span className="t-label text-white/50">{mmss(p.from)} – {mmss(p.to)}</span>
            </div>
          );
        })}
      </div>
      {notes.length > 0 && (
        <FundiNote label="fundi · notes" className="mt-6 bg-night2">
          <p>notes from run {runs.length}:</p>
          <ul className="mt-2 space-y-1">{notes.map((n) => <li key={n}>· {n}</li>)}</ul>
        </FundiNote>
      )}
      <div className="mt-8 flex justify-center">
        <button aria-label={running ? "stop" : "start"} onClick={() => (running ? stop() : (setT(0), setRunning(true)))}
          className={clsx("grid size-16 place-items-center rounded-full", running ? "bg-red" : "bg-mint")}>
          {running ? <span className="size-5 rounded-[4px] bg-white" /> : <span className="ml-1 size-0 border-y-[10px] border-l-[16px] border-y-transparent border-l-ink" />}
        </button>
      </div>
    </div>
  );
}

"use client";
import { clsx } from "clsx";

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
      onClick={() => onChange(!on)}
      className={clsx("relative h-[30px] w-[50px] shrink-0 rounded-pill transition-colors disabled:opacity-40", on ? "bg-cobalt" : "bg-line")}
    >
      <span className={clsx("absolute top-[3px] size-6 rounded-full bg-white shadow-sm transition-[left]", on ? "left-[23px]" : "left-[3px]")} />
    </button>
  );
}

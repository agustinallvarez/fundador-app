"use client";
import { useOptimistic, useTransition } from "react";
import { clsx } from "clsx";
import { setPref } from "./actions";
import type { PrefKey } from "./prefs";

export function PrefToggle({ k, on, label }: { k: PrefKey; on: boolean; label: string }) {
  const [, start] = useTransition();
  const [value, set] = useOptimistic(on);
  return (
    <button
      role="switch"
      aria-checked={value}
      aria-label={label}
      onClick={() => start(async () => { set(!value); await setPref(k, !value); })}
      className={clsx("relative h-6 w-10 shrink-0 rounded-pill transition-colors", value ? "bg-cobalt" : "bg-line")}
    >
      <span className={clsx("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", value ? "left-[18px]" : "left-0.5")} />
    </button>
  );
}

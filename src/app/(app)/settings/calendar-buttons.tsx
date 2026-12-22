"use client";
import { useState, useTransition } from "react";
import { disconnectCalendar } from "@/app/(app)/projects/meeting-actions";
import type { CalendarAccount } from "@/lib/meetings/types";

export function Disconnect({ account }: { account: CalendarAccount }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => disconnectCalendar(account, "/settings"))}
      className="t-small h-9 rounded-pill border border-line px-4 text-grey hover:border-ink/30 hover:text-ink">{pending ? "…" : "disconnect"}</button>
  );
}

export function CopyFeed({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={async () => { await navigator.clipboard?.writeText(url); setDone(true); setTimeout(() => setDone(false), 1600); }}
      className="t-label mt-2 text-cobalt">{done ? "copied. it's private, don't share it." : "or copy the feed address"}</button>
  );
}

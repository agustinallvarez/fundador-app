"use client";
import { useSyncExternalStore } from "react";

// Times are stored in UTC and shown in each person's own time zone.
// The server renders lisbon time (most of the community); the browser swaps in its own zone.
const noop = () => () => {};
export const useTimeZone = () => useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => "Europe/Lisbon");

type Style = "day" | "dayshort" | "time" | "full" | "short" | "relative";
export function fmt(iso: string, style: Style, tz: string) {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o }).format(d).toLowerCase();
  if (style === "time") return f({ hour: "2-digit", minute: "2-digit" });
  if (style === "dayshort") return f({ weekday: "short", day: "numeric" });
  if (style === "day") return f({ weekday: "short", day: "numeric", month: "short" });
  if (style === "short") return `${f({ weekday: "short", day: "numeric" })} · ${f({ hour: "2-digit", minute: "2-digit" })}`;
  if (style === "relative") {
    const dayKey = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(x);
    const today = dayKey(new Date());
    const tomorrow = dayKey(new Date(Date.now() + 86_400_000));
    const k = dayKey(d);
    const when = k === today ? "today" : k === tomorrow ? "tomorrow" : f({ weekday: "short", day: "numeric", month: "short" });
    return `${when} · ${f({ hour: "2-digit", minute: "2-digit" })}`;
  }
  return f({ weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

export function LocalTime({ iso, style = "full", className }: { iso: string; style?: Style; className?: string }) {
  const tz = useTimeZone();
  return <time dateTime={iso} className={className}>{fmt(iso, style, tz)}</time>;
}

/** "lisbon time" — the zone name people recognise */
export function ZoneName({ className }: { className?: string }) {
  const tz = useTimeZone();
  return <span className={className}>{(tz.split("/").pop() ?? tz).replace(/_/g, " ").toLowerCase()} time</span>;
}

import { endOf } from "./rules";
import type { Meeting } from "./types";

// iCalendar (RFC 5545) for one meeting or a whole feed. Works in Apple Calendar, Google, Outlook, Proton…

const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** lines longer than 75 octets are folded with CRLF + space */
function fold(line: string) {
  const out: string[] = [];
  let rest = line;
  while (new TextEncoder().encode(rest).length > 75) {
    let cut = 74;
    while (new TextEncoder().encode(rest.slice(0, cut)).length > 74) cut--;
    out.push(rest.slice(0, cut));
    rest = " " + rest.slice(cut);
  }
  out.push(rest);
  return out.join("\r\n");
}

export function vevent(m: Meeting & { projectTitle: string; projectUrl: string }) {
  if (!m.startsAt) return [];
  const where = m.joinUrl ?? "";
  const desc = [m.note, where && `join: ${where}`, `project: ${m.projectTitle} · ${m.projectUrl}`].filter(Boolean).join("\n\n");
  return [
    "BEGIN:VEVENT",
    `UID:meeting-${m.id}@thefundador.com`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(m.startsAt)}`,
    `DTEND:${stamp(endOf(m.startsAt, m.durationMin))}`,
    `SUMMARY:${esc(`${m.title} · ${m.projectTitle}`)}`,
    `DESCRIPTION:${esc(desc)}`,
    ...(where ? [`LOCATION:${esc(where)}`, `URL:${esc(where)}`] : []),
    `STATUS:${m.status === "canceled" ? "CANCELLED" : "CONFIRMED"}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(m.title)}`,
    "END:VALARM",
    "END:VEVENT",
  ];
}

export function calendar(events: string[][], name = "fundador") {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//fundador//meetings//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(name)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...events.flat(),
    "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}

import type { CalendarAccount, MeetingProvider } from "../meetings/types";

// Demo meetings for harvest (marta = viewer). Times are relative to now, on round hours (UTC = lisbon in winter).
const at = (days: number, hour: number, min = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, min, 0, 0);
  return d.toISOString();
};

export interface DemoMeeting {
  id: string;
  ideaId: string;
  title: string;
  note: string | null;
  durationMin: number;
  provider: MeetingProvider;
  joinUrl: string | null;
  status: "polling" | "confirmed" | "canceled";
  startsAt: string | null;
  createdBy: string;
  createdAt: string;
  tz: string;
  options: { id: string; startsAt: string }[];
  answers: Record<string, string[]>;
  calendarSynced: CalendarAccount | null;
  external: Partial<Record<CalendarAccount, string>>;
}

export const meetings: DemoMeeting[] = [
  {
    id: "mt-sync", ideaId: "i-harvest", title: "weekly sync", note: "where we are with the farms + what ships friday.",
    durationMin: 30, provider: "google_meet", joinUrl: null, status: "polling", startsAt: null,
    createdBy: "u-tomas", createdAt: at(-1, 10), tz: "Europe/Lisbon",
    options: [
      { id: "op-1", startsAt: at(2, 18) },
      { id: "op-2", startsAt: at(2, 19) },
      { id: "op-3", startsAt: at(3, 9, 30) },
      { id: "op-4", startsAt: at(3, 18, 30) },
    ],
    answers: { "u-tomas": ["op-1", "op-2", "op-3", "op-4"], "u-leo": ["op-2", "op-4"], "u-sam": ["op-2", "op-3"] },
    calendarSynced: null, external: {},
  },
  {
    id: "mt-landing", ideaId: "i-harvest", title: "landing review", note: "walk through the hero and the pricing page before it goes live.",
    durationMin: 45, provider: "jitsi", joinUrl: "https://meet.jit.si/fundador-harvest-k3v9q2m8xa", status: "confirmed", startsAt: at(1, 17, 30),
    createdBy: "u-marta", createdAt: at(-2, 15), tz: "Europe/Lisbon",
    options: [{ id: "op-5", startsAt: at(1, 17, 30) }, { id: "op-6", startsAt: at(1, 19) }],
    answers: { "u-marta": ["op-5", "op-6"], "u-tomas": ["op-5"], "u-leo": ["op-5", "op-6"], "u-sam": ["op-5"] },
    calendarSynced: null, external: {},
  },
];

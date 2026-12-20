import type { Profile } from "../types";

// Team meetings: someone proposes a day and a few times, everyone ticks what works,
// the slot everyone can make is picked, and it lands in each person's calendar with a call link.

/** Where the call happens. google_meet / teams / zoom create the link through the organizer's connected account. */
export const MEETING_PROVIDERS = ["google_meet", "teams", "zoom", "jitsi", "link"] as const;
export type MeetingProvider = (typeof MEETING_PROVIDERS)[number];

/** Accounts a person can connect. google → Meet + Google Calendar, microsoft → Teams + Outlook. */
export const CALENDAR_ACCOUNTS = ["google", "microsoft", "zoom"] as const;
export type CalendarAccount = (typeof CALENDAR_ACCOUNTS)[number];

export const DURATIONS = [15, 30, 45, 60] as const;
export const MAX_OPTIONS = 8;

type Person = Pick<Profile, "id" | "name" | "avatarUrl">;

export interface MeetingOption {
  id: string;
  startsAt: string; // ISO, UTC
  /** people who said this time works */
  yes: Person[];
}

export interface Meeting {
  id: string;
  ideaId: string;
  title: string;
  note: string | null;
  durationMin: number;
  provider: MeetingProvider;
  joinUrl: string | null;
  status: "polling" | "confirmed" | "canceled";
  startsAt: string | null; // set once confirmed
  createdBy: Person;
  createdAt: string;
  /** the organizer's time zone when proposing, only for "proposed in lisbon time" hints */
  tz: string;
  options: MeetingOption[];
  /** who has answered (even if nothing worked for them) */
  answered: string[];
  /** set when the event was created in the organizer's google / outlook calendar (invites went out from there) */
  calendarSynced: CalendarAccount | null;
}

export interface NewMeetingInput {
  ideaId: string;
  title: string;
  note: string | null;
  durationMin: number;
  provider: MeetingProvider;
  link: string | null;
  options: string[]; // ISO instants
  tz: string;
}

export interface CalendarConnection {
  account: CalendarAccount;
  email: string | null;
}

export const PROVIDER_LABEL: Record<MeetingProvider, string> = {
  google_meet: "google meet",
  teams: "microsoft teams",
  zoom: "zoom",
  jitsi: "jitsi · free link, no account",
  link: "my own link",
};
/** which connected account each provider needs to create the link by itself */
export const PROVIDER_ACCOUNT: Partial<Record<MeetingProvider, CalendarAccount>> = {
  google_meet: "google",
  teams: "microsoft",
  zoom: "zoom",
};

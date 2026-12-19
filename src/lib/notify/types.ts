import type { Notification, Profile, SealEarned, Skill } from "../types";

/** Figma 17.04 · one switch per type. Fundi follow-ups can be snoozed, never muted. */
export interface NotificationPrefs {
  mondayPlan: boolean;
  joins: boolean;
  slipped: boolean;
  fridayRecap: boolean;
  demoDay: boolean;
  newIdeas: boolean;
  quietOn: boolean;
  quietFrom: string; // "22:00"
  quietTo: string; // "08:00"
  tz: string;
  emailDigest: "off" | "daily" | "weekly";
  pushAsked: boolean;
}
export type PrefToggle = "mondayPlan" | "joins" | "slipped" | "fridayRecap" | "demoDay" | "newIdeas" | "quietOn";

export const DEFAULT_PREFS: NotificationPrefs = {
  mondayPlan: true, joins: true, slipped: true, fridayRecap: true, demoDay: true, newIdeas: false,
  quietOn: true, quietFrom: "22:00", quietTo: "08:00", tz: "Europe/Lisbon", emailDigest: "weekly", pushAsked: false,
};

export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
}

/** What shows once on open: a seal unlock, a badge level, or a small nudge (max 1 a day). */
export type Celebration =
  | { type: "seal"; id: string; code: string; label: string; image: string; ideaTitle: string | null; ideaSlug: string | null; owners: number | null }
  | { type: "badge"; id: string; code: string; level: number; title: string; body: string; levels: number[] }
  | { type: "nudge"; id: string; title: string; body: string | null };

export interface PublicPerson extends Pick<Profile, "id" | "name" | "avatarUrl" | "city" | "skills" | "hours"> {
  seals: SealEarned[];
}

export interface SealDetail extends SealEarned {
  how: string;
  together: Pick<Profile, "id" | "name" | "avatarUrl">[];
}

/** Figma 12.06 · what happened while you were away, in one fundi note. */
export interface AwaySummary {
  daysAway: number;
  lines: string;
  bullets: string[];
  project: { slug: string; title: string; week: number; nextTask: string | null; progress: number } | null;
}

export interface RecoveryInput {
  reason: "no_code" | "lost_email" | "compromised";
  oldEmail?: string;
  newEmail: string;
  project?: string;
}

export type { Notification, Skill };

// Domain types shared by UI, data layer and API routes.
export const SKILLS = ["design", "development", "growth", "product", "operations", "sales", "content", "data"] as const;
export type Skill = (typeof SKILLS)[number];
export const HOURS = ["3-5", "6-10", "10+"] as const;
export type Hours = (typeof HOURS)[number];
export type PlanTier = "none" | "builder" | "founder" | "studio";

export interface Profile {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  city: string | null;
  skills: Skill[];
  hours: Hours | null;
  plan: PlanTier;
  trialEndsAt: string | null;
  foundingNumber: number | null;
  onboarded: boolean;
  /** 18+ confirmed once at sign-up (only the yes/no is kept, never the date). */
  isAdult?: boolean;
}

export interface Spot {
  id: string;
  skill: Skill;
  filledBy: Pick<Profile, "id" | "name" | "avatarUrl"> | null;
}

export interface Member {
  user: Pick<Profile, "id" | "name" | "avatarUrl">;
  role: "idea" | "member";
  skill: Skill | null;
}

export interface Idea {
  id: string;
  slug: string;
  title: string;
  pitch: string;
  city: string | null;
  remoteOk: boolean;
  status: "draft" | "waitlist" | "open" | "forming" | "active" | "launched" | "archived";
  owner: Pick<Profile, "id" | "name" | "avatarUrl">;
  members: Member[];
  spots: Spot[];
  season: Season | null;
  plan: { week: number; title: string }[]; // season outline, grouped
  createdAt: string;
  // projects module (leader tools). Optional so older callers keep working.
  approval?: boolean; // leader picks who joins (founder+); off = instant join
  pausedUntil?: string | null; // season clock stopped for this team until this date
  pausedDays?: number; // days already paused this season (max 14)
  pauseNote?: string | null;
  closedAt?: string | null;
  editedAt?: string | null;
}

export interface Season {
  id: number;
  name: string;
  startsOn: string;
  demoDay: string;
  weeks: number; // build + test weeks (8..12). launch runs until demo day
  demoDayWeek?: number; // 12..16, defaults to 16
}

export interface Task {
  id: string;
  ideaId: string;
  week: number;
  title: string;
  owner: Pick<Profile, "id" | "name" | "avatarUrl"> | null;
  ownerSkill: Skill | null;
  hours: number;
  dueOn: string | null;
  status: "todo" | "done" | "moved";
  late: boolean;
  steps: { title: string; done: boolean }[];
}

export interface Message {
  id: string;
  ideaId: string;
  user: Pick<Profile, "id" | "name" | "avatarUrl"> | null; // null = fundi
  body: string;
  createdAt: string;
}

export type FundiKind = "plan" | "follow_up" | "recap" | "slip" | "answer" | "nudge" | "intro";
export interface FundiEvent {
  id: string;
  ideaId: string | null;
  kind: FundiKind;
  title: string | null;
  body: string;
  needsAction: boolean;
  createdAt: string;
  payload?: Record<string, unknown>;
}

export type NotificationKind =
  | "join" | "spot_filled" | "member_left" | "mention" | "task_due" | "task_late" | "checkin" | "fundi"
  | "wave_open" | "demo_day" | "new_idea" | "seal" | "badge" | "system";
export interface Notification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  href: string | null;
  read: boolean;
  createdAt: string;
  actor?: Pick<Profile, "id" | "name" | "avatarUrl"> | null;
  ideaId?: string | null;
  fundiKind?: FundiKind | null;
}

export interface SealEarned {
  code: string;
  label: string;
  image: string;
  ideaTitle: string | null;
  earnedAt: string;
  serial?: string | null;
}

export interface WaitlistEntry {
  email: string;
  position: number;
  refCode: string;
  invites: { name: string; status: "joined" | "idea" | "invited" }[];
  foundingSpotsLeft: number;
  nextWave: string;
  stats: { people: number; ideas: number; seasonStart: string };
}

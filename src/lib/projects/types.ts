// Projects module: team, season, demo day, after demo day, safety.
import type { Idea, Season, Skill, Task } from "../types";

export type Person = { id: string; name: string; avatarUrl: string | null };

export interface TeamMember {
  user: Person;
  role: "idea" | "member";
  skill: Skill | null;
  joinedAt: string;
  equityPct: number;
}
export interface DepartedMember {
  user: Person;
  skill: Skill | null;
  leftAt: string;
  vestedWeeks: number;
  vestedPct: number;
  reason: RemoveReason | "left" | null;
}
export interface TeamView {
  members: TeamMember[];
  departed: DepartedMember[];
  inviteCode: string;
  full: boolean;
}

export const REMOVE_REASONS = {
  no_show: "hasn't shown up in 2 weeks",
  not_fit: "not a fit for the role",
  agreed: "we agreed together",
  other: "something else",
} as const;
export type RemoveReason = keyof typeof REMOVE_REASONS;

export interface RemovePreview {
  vestedWeeks: number;
  vestedPct: number; // what the person keeps
  eachAfter: number; // what each remaining owner holds after
  ownersAfter: number;
}

export interface Applicant {
  id: string;
  user: Person;
  skill: Skill;
  hours: string | null;
  meta: string; // "8 h/week · 3 projects done" / "new here"
  fitPct: number;
  createdAt: string;
  expiresAt: string;
}
export interface FitSuggestion { user: Person; skill: Skill; city: string; fitPct: number }

export interface NewTaskInput {
  ideaId: string;
  week: number;
  title: string;
  ownerId: string | null;
  hours: number;
  dueOn: string | null;
  steps: string[];
}
export type TaskPatch = Partial<Pick<NewTaskInput, "title" | "ownerId" | "hours" | "dueOn" | "week">> & { status?: Task["status"] };

export interface IdeaPatch { title?: string; pitch?: string; approval?: boolean }

// ── season + waves (Figma 06.01, 21.08)
export interface Wave { n: number; label: string; people: number; status: "done" | "open" | "next" }
export interface SeasonOverview {
  season: Season;
  started: boolean;
  membersIn: number;
  opensAt: number; // the season opens once this many members are in
  ideasReady: number;
  teamsForming: number;
  fullTeams: number;
  openSpots: number;
  waves: Wave[];
}
export interface ComingUp { title: string; meta: string; kind: "calendar" | "fundi"; href?: string }

// ── demo day (Figma 06.02–06.05)
export interface DemoSlot { time: string; ideaId: string | null; ideaTitle: string | null }
export interface DemoDay {
  date: string;
  week: number;
  tz: string;
  slotMinutes: number;
  slots: DemoSlot[];
  mySlot: string | null;
  changeableUntilWeek: number;
  live: boolean;
  watching: number;
}

// ── after demo day (Figma 15)
export const NEXT_CHOICES = {
  keep: { title: "keep building", body: "join the next season with the same team. new 12-week plan." },
  outside: { title: "take it outside", body: "export everything and keep going on your own." },
  archive: { title: "archive it", body: "becomes a case on each profile." },
} as const;
export type NextChoice = keyof typeof NEXT_CHOICES;
export interface Ballot { user: Person; vote: "yes" | "no" | null }
export interface NextVote {
  id: string;
  choice: NextChoice;
  proposedBy: Person;
  closesAt: string;
  ballots: Ballot[];
  result: "pending" | "passed" | "failed";
}
export interface Wrapped { weeksDone: number; weeks: number; tasksDone: number; seals: number; reachedDemoDay: boolean }

// ── safety (Figma 16)
export const REPORT_REASONS = {
  spam: "fake profile or spam",
  harassment: "rude or harassing",
  money: "asking for money or crypto",
  stolen: "stole my idea or work",
  minor: "under 18",
  other: "something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
export interface ReportInput {
  targetUser?: string;
  targetIdea?: string;
  targetMessage?: string;
  reason: ReportReason;
  details: string;
}
export const TEAM_PROBLEMS = {
  not_doing_part: "someone isn't doing their part",
  direction: "we disagree on the direction",
  rude: "someone was rude",
  leave: "i want to leave",
} as const;
export type TeamProblem = keyof typeof TEAM_PROBLEMS;

export interface PublicProfile {
  user: Person;
  skills: Skill[];
  city: string | null;
  projects: number;
  blocked: boolean;
}

export type ProjectView = Idea & { leader: boolean };

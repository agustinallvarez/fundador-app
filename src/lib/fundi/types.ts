// Fundi's own domain types. Shared by the engine, the store, API routes and screens.
import type { FundiEvent, Hours, Idea, PlanTier, Profile, Skill, Task } from "../types";

export type Person = Pick<Profile, "id" | "name" | "avatarUrl">;

/** What fundi can do in one project for one person (Figma 18 "fundi by plan"). */
export type FundiLevel = "full" | "basic" | "paused" | "none";

/** One milestone of the 12-week plan. Weeks are 1..weeks; demo day sits after the build. */
export interface Milestone {
  week: number;
  title: string;
  outcome: string; // what "done" looks like, one line
  owners: Skill[] | ["idea"];
}

export interface RoadmapPlan {
  ideaId: string;
  weeks: number;
  milestones: Milestone[];
  approvedAt: string | null;
  createdAt: string;
}

/** A concrete change fundi proposes. The team approves, then it is applied to tasks. */
export type TaskChange =
  | { op: "move"; taskId: string; toWeek?: number; toDue?: string }
  | { op: "reassign"; taskId: string; toUserId: string }
  | { op: "resize"; taskId: string; hours: number }
  | { op: "split"; taskId: string; parts: { title: string; ownerId: string | null; hours: number; due?: string }[] }
  | { op: "cut"; taskId: string; note: string }
  | { op: "create"; title: string; ownerId: string | null; week: number; hours: number; due?: string | null };

export interface SlipOption {
  id: "more" | "split" | "cut";
  title: string;
  body: string;
  changes: TaskChange[];
}

export interface CheckinRecord {
  userId: string;
  week: number;
  feeling: "heavy" | "ok" | "good" | "great";
  stuck: string;
  createdAt: string;
}

export interface FundiSettings {
  mondayPlan: boolean;
  fridayRecap: boolean;
  checkinsInChat: boolean;
}

/** Everything fundi needs to reason about one project. */
export interface FundiProject {
  idea: Idea;
  tasks: Task[];
  checkins: CheckinRecord[];
  leader: Person & { plan: PlanTier };
  memberHours: Record<string, Hours | null>;
  settings: FundiSettings;
  roadmap: RoadmapPlan | null;
}

export interface InterviewTurn {
  role: "fundi" | "you";
  text: string;
  /** fundi only: this turn re-explains the current question instead of asking a new one. */
  help?: boolean;
}

export interface Interview {
  id: string;
  ideaId: string | null;
  turns: InterviewTurn[];
  doneAt: string | null;
}

export type NewFundiEvent = Omit<FundiEvent, "id" | "createdAt"> & { userId?: string | null; dedupeKey?: string };

export interface WeekPlanRow {
  person: Person;
  role: string;
  hours: number;
  budget: number;
  tasks: { title: string; hours: number; due: string | null }[];
}

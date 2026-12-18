import type { FundiEvent } from "../../types";
import type { FundiProject, FundiSettings, Interview, InterviewTurn, Milestone, NewFundiEvent, TaskChange } from "../types";

/**
 * Fundi's data needs, kept apart from the app-wide DataSource so the fundi module can
 * grow without touching shared files. Demo and Supabase both implement it.
 * Every method that reads a project checks that the viewer is a member.
 */
export interface FundiStore {
  /** One project with everything fundi reasons about. null if missing or not a member. */
  project(ideaId: string): Promise<FundiProject | null>;
  projectBySlug(slug: string): Promise<FundiProject | null>;
  /** Cron only (service role): every project in an active season. */
  projectsForTick(): Promise<FundiProject[]>;

  /** The viewer's feed: team events of their projects + events addressed to them. */
  feed(ideaId?: string): Promise<FundiEvent[]>;
  event(id: string): Promise<FundiEvent | null>;
  /** Inserts events, skipping any whose dedupeKey already exists. Returns how many were added. */
  addEvents(events: NewFundiEvent[]): Promise<number>;
  resolve(id: string, choice?: string): Promise<void>;

  applyChanges(ideaId: string, changes: TaskChange[]): Promise<void>;
  saveRoadmap(ideaId: string, milestones: Milestone[], weeks: number, approved: boolean): Promise<void>;
  saveSettings(ideaId: string, settings: FundiSettings): Promise<void>;
  /** Fundi speaks in the team chat (user = null). */
  say(ideaId: string, body: string): Promise<void>;

  interview(ideaId: string): Promise<Interview | null>;
  saveInterview(ideaId: string, turns: InterviewTurn[], done: boolean): Promise<void>;

  /** Asks by the viewer since a date, for the basic weekly limit. */
  asksSince(iso: string): Promise<number>;
  logAsk(ideaId: string): Promise<void>;
}

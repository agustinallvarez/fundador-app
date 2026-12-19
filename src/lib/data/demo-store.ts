import "server-only";
import * as seed from "../demo/seed";
import * as extra from "../demo/seed-projects";
import type { Idea, Profile, Task } from "../types";
import type { Applicant, DepartedMember, NextVote, ReportInput } from "../projects/types";

// In-memory store per server process: good enough for previews and design QA.
// Kept on globalThis so route handlers and pages (separate module graphs in dev) share it.
const initial = {
  viewer: structuredClone(seed.viewer) as Profile,
  ideas: structuredClone([...seed.ideas, ...extra.ideas]) as Idea[],
  tasks: structuredClone([...seed.tasks, ...extra.tasks]) as Task[],
  messages: structuredClone(seed.messages),
  fundi: structuredClone(seed.fundiEvents),
  notifications: structuredClone(seed.notifications),
  // projects module
  joinedAt: { ...extra.joinedAt } as Record<string, string>,
  departed: structuredClone(extra.departed) as (DepartedMember & { ideaId: string })[],
  applicants: structuredClone(extra.applicants).map((a) => ({ ...a, ideaId: "i-frame" })) as (Applicant & { ideaId: string })[],
  invites: [] as { ideaId: string; userId: string }[],
  slots: { [seed.season.id]: { ...extra.bookedSlots } } as Record<number, Record<string, string>>, // time → idea title/slug
  votes: {} as Record<string, NextVote>,
  reports: [] as (ReportInput & { ref: string; at: string })[],
  blocks: [] as string[],
  // fundi module
  checkins: [] as { ideaId: string; userId: string; week: number; feeling: "heavy" | "ok" | "good" | "great"; stuck: string; createdAt: string }[],
};
const g = globalThis as unknown as { __fundadorDemoStore?: typeof initial };
export const store = (g.__fundadorDemoStore ??= initial);

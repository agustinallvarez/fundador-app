import type { Billing } from "../billing/rules";
import type { ProjectsSource } from "./projects-source";
import type { MeetingsSource } from "./meetings-source";
import type { AwaySummary, Celebration, NotificationPrefs, PublicPerson, PushSubscriptionInput, SealDetail } from "../notify/types";
import type { FundiEvent, Hours, Idea, Message, Notification, PlanTier, Profile, SealEarned, Skill, Task, WaitlistEntry } from "../types";

export interface IdeaFilters {
  skill?: Skill;
  city?: string;
}

export interface OnboardingInput {
  name?: string;
  skills: Skill[];
  hours: Hours;
  city: string;
}

export interface NewIdeaInput {
  title: string;
  pitch: string;
  city: string | null;
  spots: Skill[];
}

export interface CheckinInput {
  ideaId: string;
  week: number;
  feeling: "heavy" | "ok" | "good" | "great";
  stuck: string;
}

/** Everything the UI can ask of the backend. Demo and Supabase both implement it. */
export interface DataSource extends ProjectsSource, MeetingsSource {
  viewer(): Promise<Profile | null>;
  saveOnboarding(input: OnboardingInput): Promise<void>;

  listIdeas(filters?: IdeaFilters): Promise<Idea[]>;
  getIdea(slug: string): Promise<Idea | null>;
  joinIdea(slug: string, skill: Skill): Promise<{ ok: true; requested?: boolean } | { ok: false; reason: "plan_required" | "project_cap" | "spot_taken" }>;
  postIdea(input: NewIdeaInput): Promise<{ ok: true; slug: string } | { ok: false; reason: "plan_required" }>;

  myProjects(): Promise<Idea[]>;
  tasks(ideaId: string): Promise<Task[]>;
  setTaskDone(taskId: string, done: boolean): Promise<void>;
  messages(ideaId: string): Promise<Message[]>;
  postMessage(ideaId: string, body: string): Promise<void>;
  submitCheckin(input: CheckinInput): Promise<void>;

  fundiFeed(): Promise<FundiEvent[]>;
  resolveFundi(eventId: string, choice?: string): Promise<void>;

  notifications(): Promise<Notification[]>;
  markAllRead(): Promise<void>;

  seals(userId: string): Promise<{ earned: SealEarned[]; locked: Omit<SealEarned, "ideaTitle" | "earnedAt">[] }>;
  waitlist(): Promise<WaitlistEntry | null>;
  /** Plan, trial, grace, founding 100 (payments module, src/lib/billing). */
  billing(opts?: { details?: boolean }): Promise<Billing>;

  // ── module 4 · inbox, notifications, seals, returning sign-in
  notificationPrefs(): Promise<NotificationPrefs>;
  saveNotificationPrefs(patch: Partial<NotificationPrefs>): Promise<void>;
  /** Save this device's push subscription, and/or drop one by endpoint. */
  savePushSubscription(sub: PushSubscriptionInput | null, removeEndpoint?: string): Promise<void>;
  /** Marks one notification read and returns where it points. */
  markNotificationRead(id: string): Promise<string | null>;
  /** The one seal / badge / nudge to show on open, if any. */
  pendingCelebration(): Promise<Celebration | null>;
  markCelebrationSeen(c: Pick<Celebration, "type" | "id">): Promise<void>;
  sealDetail(userId: string, code: string): Promise<SealDetail | null>;
  publicPerson(userId: string): Promise<PublicPerson | null>;
  /** days: how long they were away (the sign-in callback measures it before updating last seen). */
  awaySummary(days?: number): Promise<AwaySummary | null>;
  /** Stores only "18+ yes" for the signed-in user, never the date. */
  confirmAdult(): Promise<void>;

  /** Demo only: pretend checkout succeeded. Supabase mode goes through Stripe. */
  setPlan?(tier: PlanTier): Promise<void>;
}

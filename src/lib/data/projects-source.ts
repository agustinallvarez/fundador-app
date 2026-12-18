import type { Task } from "../types";
import type {
  Applicant, DemoDay, FitSuggestion, IdeaPatch, NewTaskInput, NextChoice, NextVote, PublicProfile, RemovePreview,
  RemoveReason, ReportInput, SeasonOverview, TaskPatch, TeamProblem, TeamView, Wrapped,
} from "../projects/types";

/** Projects module: tasks, season, leader tools, demo day, after demo day, safety. */
export interface ProjectsSource {
  // tasks
  createTask(input: NewTaskInput): Promise<Task>;
  updateTask(taskId: string, patch: TaskPatch): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
  toggleStep(taskId: string, index: number): Promise<void>;
  addStep(taskId: string, title: string): Promise<void>;

  // season
  seasonOverview(): Promise<SeasonOverview | null>;

  // team + leader tools (only the idea's owner can change things)
  team(ideaId: string): Promise<TeamView>;
  removePreview(ideaId: string, userId: string): Promise<RemovePreview>;
  removeMember(ideaId: string, userId: string, reason: RemoveReason): Promise<RemovePreview>;
  leaveProject(ideaId: string): Promise<RemovePreview>;
  changeRole(ideaId: string, userId: string, skill: string): Promise<void>;
  fitSuggestions(ideaId: string): Promise<FitSuggestion[]>;
  inviteToSpot(ideaId: string, userIds: string[]): Promise<void>;
  applicants(ideaId: string): Promise<Applicant[]>;
  decideApplicant(applicantId: string, accept: boolean): Promise<{ ok: boolean; reason?: "spot_taken" | "not_leader" }>;
  pauseProject(ideaId: string, weeks: 1 | 2, note: string): Promise<{ ok: boolean; reason?: "limit" | "not_leader" }>;
  resumeProject(ideaId: string): Promise<void>;
  closeProject(ideaId: string, note: string): Promise<void>;
  updateIdea(ideaId: string, patch: IdeaPatch): Promise<void>;

  // demo day
  demoDay(ideaId: string): Promise<DemoDay>;
  bookDemoSlot(ideaId: string, time: string): Promise<{ ok: boolean; reason?: "taken" | "locked" }>;

  // after demo day
  wrapped(ideaId: string): Promise<Wrapped>;
  nextVote(ideaId: string): Promise<NextVote | null>;
  proposeNext(ideaId: string, choice: NextChoice): Promise<void>;
  castVote(ideaId: string, yes: boolean): Promise<void>;

  // safety
  person(userId: string): Promise<PublicProfile | null>;
  report(input: ReportInput): Promise<{ ref: string }>;
  block(userId: string): Promise<void>;
  unblock(userId: string): Promise<void>;
  blockedIds(): Promise<string[]>;
  teamProblem(ideaId: string, kind: TeamProblem, note: string): Promise<void>;
}

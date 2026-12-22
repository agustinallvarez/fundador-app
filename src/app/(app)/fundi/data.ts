import "server-only";
import { db } from "@/lib/data";
import { projectFundi } from "@/lib/fundi/access";
import { fundiDb } from "@/lib/fundi/store";
import { fundiWeek } from "@/lib/fundi/engine";

/** Shared loader for fundi screens: viewer, the chosen project (?team=slug), its fundi level and week. */
export async function loadFundi(team?: string) {
  const viewer = (await db.viewer())!;
  const projects = await db.myProjects();
  const idea = projects.find((p) => p.slug === team) ?? projects.find((p) => p.status === "active") ?? projects[0] ?? null;
  const project = idea ? await fundiDb.project(idea.id) : null;
  const access = project ? projectFundi(project.leader, viewer.plan) : { level: "none" as const, via: null };
  const week = idea ? fundiWeek(idea) : 1;
  return { viewer, projects, project, access, week, isLeader: !!project && project.idea.owner.id === viewer.id };
}

export async function loadEvent(id: string) {
  const event = await fundiDb.event(id);
  if (!event?.ideaId) return null;
  const project = await fundiDb.project(event.ideaId);
  if (!project) return null;
  const viewer = (await db.viewer())!;
  return { event, project, viewer, access: projectFundi(project.leader, viewer.plan), week: fundiWeek(project.idea) };
}

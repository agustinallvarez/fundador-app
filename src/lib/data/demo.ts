import "server-only";
import { cookies } from "next/headers";
import * as seed from "../demo/seed";
import { activeProjectCap, canJoin, canPost } from "../plans";
import type { Idea, PlanTier } from "../types";
import type { DataSource } from "./source";
import { demoBilling } from "../billing/demo";
import { store } from "./demo-store";
import { demoProjects } from "./demo-projects";
import { demoInbox } from "./demo-inbox";
import { demoMeetings } from "./demo-meetings";
const PLAN_COOKIE = "fundador_demo_plan";

async function currentPlan(): Promise<PlanTier> {
  return (await demoBilling.read()).tier; // grace + trial aware
}
const me = () => ({ id: store.viewer.id, name: store.viewer.name, avatarUrl: store.viewer.avatarUrl });
const isMember = (i: Idea) => i.members.some((m) => m.user.id === store.viewer.id);

export const demo: DataSource = {
  ...demoProjects,
  ...demoMeetings,
  async viewer() {
    const b = await demoBilling.read();
    return { ...store.viewer, isAdult: true, plan: b.tier, trialEndsAt: b.status === "trialing" ? b.trialEndsAt : null };
  },
  async saveOnboarding(input) {
    Object.assign(store.viewer, { skills: input.skills, hours: input.hours, city: input.city, onboarded: true });
    if (input.name) store.viewer.name = input.name;
  },

  async listIdeas(f = {}) {
    return store.ideas.filter(
      (i) =>
        !isMember(i) &&
        !store.blocks.includes(i.owner.id) &&
        ["open", "forming"].includes(i.status) &&
        (!f.skill || i.spots.some((s) => s.skill === f.skill && !s.filledBy)) &&
        (!f.city || (f.city === "remote" ? i.remoteOk : i.city === f.city)),
    );
  },
  async getIdea(slug) {
    return store.ideas.find((i) => i.slug === slug) ?? null;
  },
  async joinIdea(slug, skill) {
    const plan = await currentPlan();
    if (!canJoin(plan)) return { ok: false, reason: "plan_required" };
    const active = store.ideas.filter(isMember).filter((i) => i.status !== "launched").length;
    if (active >= activeProjectCap(plan)) return { ok: false, reason: "project_cap" };
    const idea = store.ideas.find((i) => i.slug === slug);
    const spot = idea?.spots.find((s) => s.skill === skill && !s.filledBy);
    if (!idea || !spot) return { ok: false, reason: "spot_taken" };
    if (store.blocks.includes(idea.owner.id)) return { ok: false, reason: "spot_taken" };
    if (idea.approval) {
      // founder ideas where the leader picks who joins: becomes a request (3 days to answer)
      if (!store.applicants.some((a) => a.ideaId === idea.id && a.user.id === store.viewer.id))
        store.applicants.push({ id: `ap${Date.now()}`, ideaId: idea.id, user: me(), skill, hours: store.viewer.hours, meta: `${skill} · ${store.viewer.hours ?? "?"} h/week`, fitPct: 90, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 3 * 864e5).toISOString() });
      return { ok: true, requested: true };
    }
    spot.filledBy = me();
    store.joinedAt[`${idea.id}:${store.viewer.id}`] = new Date().toISOString();
    idea.members.push({ user: me(), role: "member", skill });
    if (idea.spots.every((s) => s.filledBy)) idea.status = "forming";
    store.notifications.unshift({ id: `n${Date.now()}`, kind: "seal", title: `you joined ${idea.title}`, body: "seal unlocked · first team", href: `/projects/${idea.slug}`, read: false, createdAt: new Date().toISOString() });
    return { ok: true };
  },
  async postIdea(input) {
    if (!canPost(await currentPlan())) return { ok: false, reason: "plan_required" };
    const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `idea-${Date.now()}`;
    store.ideas.unshift({
      id: `i-${slug}`, slug, title: input.title, pitch: input.pitch, city: input.city, remoteOk: !input.city, status: "open",
      owner: me(), members: [{ user: me(), role: "idea", skill: null }],
      spots: input.spots.map((skill, n) => ({ id: `new-${slug}-${n}`, skill, filledBy: null })),
      season: seed.season, plan: [{ week: 1, title: "brand + landing" }, { week: 3, title: "first 10 customers" }, { week: 9, title: "test with real users" }, { week: 16, title: "demo day" }],
      createdAt: new Date().toISOString(),
    });
    return { ok: true, slug };
  },

  async myProjects() {
    return store.ideas.filter(isMember);
  },
  async tasks(ideaId) {
    return store.tasks.filter((t) => t.ideaId === ideaId);
  },
  async setTaskDone(id, done) {
    const t = store.tasks.find((x) => x.id === id);
    if (t) Object.assign(t, { status: done ? "done" : "todo", late: !done && t.dueOn! < new Date().toISOString().slice(0, 10) });
  },
  async messages(ideaId) {
    return store.messages.filter((m) => m.ideaId === ideaId);
  },
  async postMessage(ideaId, body) {
    store.messages.push({ id: `m${Date.now()}`, ideaId, user: me(), body, createdAt: new Date().toISOString() });
  },
  async submitCheckin(input) {
    store.checkins = store.checkins.filter((c) => !(c.ideaId === input.ideaId && c.userId === store.viewer.id && c.week === input.week));
    store.checkins.push({ ...input, userId: store.viewer.id, createdAt: new Date().toISOString() });
  },

  async fundiFeed() {
    return store.fundi;
  },
  async resolveFundi(id) {
    const e = store.fundi.find((x) => x.id === id);
    if (e) e.needsAction = false;
  },

  async notifications() {
    return store.notifications;
  },
  async markAllRead() {
    store.notifications.forEach((n) => (n.read = true));
  },

  async seals() {
    return { earned: seed.sealsEarned, locked: seed.sealsLocked };
  },
  async waitlist() {
    return {
      email: "marta@studio.pt", position: 214, refCode: "marta",
      invites: [{ name: "leo", status: "idea" }, { name: "sam", status: "joined" }, { name: "nadia", status: "invited" }],
      foundingSpotsLeft: 63, nextWave: "jan 5", stats: { people: 142, ideas: 31, seasonStart: "jan 12" },
    };
  },
  billing: (opts) => demoBilling.read(opts),
  ...demoInbox(store),
  async setPlan(tier) {
    const jar = await cookies();
    jar.set(PLAN_COOKIE, tier, { path: "/", maxAge: 60 * 60 * 24 * 30 });
    jar.delete("fundador_demo_billing"); // billing state is rebuilt from the plan cookie
  },
};

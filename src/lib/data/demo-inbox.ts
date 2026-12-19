import "server-only";
import * as seed from "../demo/seed";
import { personas, sealSerials } from "../demo/inbox-seed";
import { badgeCopy, sealInfo } from "../seals";
import { DEFAULT_PREFS, type Celebration, type NotificationPrefs } from "../notify/types";
import type { Idea, Notification } from "../types";
import type { DataSource } from "./source";

type InboxMethods = Pick<DataSource,
  "notificationPrefs" | "saveNotificationPrefs" | "savePushSubscription" | "markNotificationRead" | "pendingCelebration"
  | "markCelebrationSeen" | "sealDetail" | "publicPerson" | "awaySummary" | "confirmAdult">;

interface Store {
  viewer: { id: string; name: string };
  ideas: Idea[];
  notifications: Notification[];
}

// Demo-only state for module 4. Lives next to the main demo store, per server process.
const gl = globalThis as unknown as { __fundadorDemoInbox?: typeof fresh };
const fresh = {
  prefs: { ...DEFAULT_PREFS } as NotificationPrefs,
  pushSubs: new Map<string, unknown>(),
  celebrated: new Set<string>(),
  queue: [] as Celebration[],
  lastNudgeDay: "",
};
const local = (gl.__fundadorDemoInbox ??= fresh);

/** Demo QA: /api/demo/celebrate?type=badge|nudge|seal queues a pop-up. */
export function queueDemoCelebration(type: "seal" | "badge" | "nudge") {
  const id = `demo-${type}-${Date.now()}`;
  if (type === "badge") {
    const c = badgeCopy("projects_done", 3);
    local.queue.push({ type: "badge", id, code: "projects_done", level: 3, title: c.title, body: c.body, levels: c.levels });
  } else if (type === "nudge") {
    local.lastNudgeDay = "";
    local.queue.push({ type: "nudge", id, title: "4 weeks on time in a row.", body: "harvest is your best streak yet. leo and sam noticed." });
  } else {
    const s = sealInfo("first_team");
    local.queue.push({ type: "seal", id, code: "first_team", label: s.label, image: s.image, ideaTitle: "harvest", ideaSlug: "harvest", owners: 4 });
  }
}

export function demoInbox(store: Store): InboxMethods {
  return {
    async notificationPrefs() {
      return local.prefs;
    },
    async saveNotificationPrefs(patch) {
      Object.assign(local.prefs, patch);
    },
    async savePushSubscription(sub, removeEndpoint) {
      if (sub) local.pushSubs.set(sub.endpoint, sub);
      if (removeEndpoint) local.pushSubs.delete(removeEndpoint);
      local.prefs.pushAsked = true;
    },
    async markNotificationRead(id) {
      const n = store.notifications.find((x) => x.id === id);
      if (!n) return null;
      n.read = true;
      return n.href;
    },

    async pendingCelebration() {
      if (local.queue.length) {
        const c = local.queue[0];
        if (c.type !== "nudge" || local.lastNudgeDay !== new Date().toDateString()) return c;
      }
      // a fresh "you joined" from joinIdea() becomes the seal moment
      const n = store.notifications.find((x) => x.kind === "seal" && !x.read && !local.celebrated.has(x.id));
      if (!n) return null;
      const slug = n.href?.split("/").pop() ?? null;
      const idea = store.ideas.find((i) => i.slug === slug) ?? null;
      const s = sealInfo("first_team");
      return { type: "seal", id: n.id, code: "first_team", label: s.label, image: s.image, ideaTitle: idea?.title ?? null, ideaSlug: idea?.slug ?? null, owners: idea?.members.length ?? null };
    },
    async markCelebrationSeen({ type, id }) {
      local.queue = local.queue.filter((c) => c.id !== id);
      local.celebrated.add(id);
      if (type === "nudge") local.lastNudgeDay = new Date().toDateString();
    },

    async sealDetail(userId, code) {
      const p = personas[userId];
      if (!p?.seals.includes(code)) return null;
      const info = sealInfo(code);
      const earned = seed.sealsEarned.find((s) => s.code === code);
      const harvest = store.ideas.find((i) => i.slug === "harvest")!;
      const withIdea = code !== "founding_100";
      return {
        code, label: info.label, image: info.image, how: info.how,
        ideaTitle: withIdea ? "harvest" : null,
        earnedAt: earned?.earnedAt ?? new Date().toISOString(),
        serial: sealSerials[code] ?? null,
        together: withIdea ? harvest.members.map((m) => m.user) : [],
      };
    },
    async publicPerson(userId) {
      const base = Object.values(seed.people).find((p) => p.id === userId);
      const p = personas[userId];
      if (!base || !p) return null;
      return {
        ...base, city: p.city, skills: p.skills, hours: p.hours,
        seals: p.seals.map((code) => ({ code, ...sealInfo(code), ideaTitle: null, earnedAt: new Date().toISOString() })),
      };
    },
    async awaySummary(days) {
      const harvest = store.ideas.find((i) => i.slug === "harvest")!;
      const mine = seed.tasks.filter((t) => t.owner?.id === store.viewer.id && t.status === "todo");
      return {
        daysAway: days ?? 6,
        lines: "harvest moved into week 04. leo finished the orders api, sam ran 5 interviews. one task waits for you.",
        bullets: [mine[0] ? `${mine[0].title} · due thursday` : "nothing due", "sam asked you about the logo"],
        project: { slug: harvest.slug, title: harvest.title, week: 4, nextTask: mine[0]?.title ?? null, progress: 0.36 },
      };
    },
    async confirmAdult() {},
  };
}

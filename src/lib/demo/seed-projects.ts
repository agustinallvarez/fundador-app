// Extra demo data for the projects module: a team marta leads (frame) with
// people asking to join, and a team from an earlier season (sunday) whose demo
// day is over, so leader tools and "after demo day" can be tried in demo mode.
import type { Idea, Season, Task } from "../types";
import type { Applicant, DepartedMember, FitSuggestion } from "../projects/types";
import { people, season } from "./seed";

const day = 86_400_000;
const iso = (d: number) => new Date(Date.now() + d * day).toISOString();
const date = (d: number) => iso(d).slice(0, 10);

export const pastSeason: Season = { id: 0, name: "season 0 · beta", startsOn: date(-116), demoDay: date(-11), weeks: 12, demoDayWeek: 16 };

export const frame: Idea = {
  id: "i-frame", slug: "frame", title: "frame", pitch: "portfolio reviews for junior designers, by working designers.",
  city: "lisbon", remoteOk: false, status: "open", owner: people.marta,
  members: [
    { user: people.marta, role: "idea", skill: null },
    { user: people.nadia, role: "member", skill: "development" },
  ],
  spots: [
    { id: "fr1", skill: "development", filledBy: people.nadia },
    { id: "fr2", skill: "growth", filledBy: null },
    { id: "fr3", skill: "content", filledBy: null },
  ],
  season, plan: [{ week: 1, title: "review format + landing" }, { week: 4, title: "first 20 reviews" }, { week: 16, title: "demo day" }],
  createdAt: iso(-9), approval: true, pausedDays: 0, pausedUntil: null,
};

export const sunday: Idea = {
  id: "i-sunday", slug: "sunday", title: "sunday", pitch: "meal-prep subscriptions for people on night shifts.",
  city: "porto", remoteOk: true, status: "active", owner: people.sam,
  members: [
    { user: people.sam, role: "idea", skill: null },
    { user: people.marta, role: "member", skill: "design" },
    { user: people.leo, role: "member", skill: "development" },
    { user: people.ines, role: "member", skill: "growth" },
  ],
  spots: [
    { id: "su1", skill: "design", filledBy: people.marta },
    { id: "su2", skill: "development", filledBy: people.leo },
    { id: "su3", skill: "growth", filledBy: people.ines },
  ],
  season: pastSeason, plan: [{ week: 1, title: "menu + landing" }, { week: 6, title: "first 30 subscribers" }, { week: 16, title: "demo day" }],
  createdAt: iso(-120), pausedDays: 0, pausedUntil: null,
};

export const ideas = [frame, sunday];

// joined dates: "<ideaId>:<userId>" → iso. Missing = season start.
export const joinedAt: Record<string, string> = {
  "i-harvest:u-sam": iso(-16), "i-harvest:u-leo": iso(-16), "i-harvest:u-marta": iso(-15),
  "i-frame:u-nadia": iso(-5),
};

let n = 100;
function task(ideaId: string, week: number, title: string, owner: (typeof people)[string], hours: number, dueIn: number, status: Task["status"] = "todo"): Task {
  return { id: `t${++n}`, ideaId, week, title, owner, ownerSkill: null, hours, dueOn: date(dueIn), status, late: status === "todo" && dueIn < 0, steps: [] };
}
export const tasks: Task[] = [
  task("i-frame", 3, "review format, 1 page", people.marta, 2, 1),
  task("i-frame", 3, "landing with a booking form", people.nadia, 4, 3),
  task("i-frame", 3, "list 30 junior designers to invite", people.marta, 1, -1),
  ...Array.from({ length: 14 }, (_, i) => task("i-sunday", 1 + Math.floor(i / 1.2), ["menu test", "landing", "stripe", "first 10 subscribers", "packaging", "delivery route"][i % 6], [people.sam, people.marta, people.leo, people.ines][i % 4], 2, -100 + i * 6, "done")),
];

export const applicants: Applicant[] = [
  { id: "ap1", user: people.maya, skill: "growth", hours: "6-10", meta: "growth · 8 h/week · 3 projects done", fitPct: 94, createdAt: iso(-1), expiresAt: iso(2) },
  { id: "ap2", user: people.joao, skill: "growth", hours: "6-10", meta: "growth · 6 h/week · new here", fitPct: 89, createdAt: iso(-0.5), expiresAt: iso(2.5) },
  { id: "ap3", user: people.ines, skill: "content", hours: "3-5", meta: "content · 5 h/week", fitPct: 76, createdAt: iso(-0.2), expiresAt: iso(2.8) },
];

export const suggestions: FitSuggestion[] = [
  { user: people.nadia, skill: "growth", city: "porto", fitPct: 92 },
  { user: people.joao, skill: "growth", city: "lisbon", fitPct: 88 },
  { user: { id: "u-eli", name: "eli", avatarUrl: null }, skill: "growth", city: "remote", fitPct: 81 },
];

export const departed: (DepartedMember & { ideaId: string })[] = [];

// demo day slots booked by other teams this season
export const bookedSlots: Record<string, string> = { "18:00": "tide", "18:05": "pasta lab", "18:20": "route" };

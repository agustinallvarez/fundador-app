import type { FundiEvent, Idea, Message, Notification, Profile, Season, Task } from "../types";

// Demo data mirrors the Figma persona set: marta (design) is the viewer,
// team harvest = tomás (idea), leo (dev), sam (growth), marta.
const day = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();
const date = (offsetDays: number) => iso(offsetDays).slice(0, 10);

// up to 12 weeks to build + test, launch until demo day in week 16 (day 105 after kickoff).
export const season: Season = { id: 1, name: "season i", startsOn: date(-16), demoDay: date(-16 + 105), weeks: 12, demoDayWeek: 16 };

type P = Pick<Profile, "id" | "name" | "avatarUrl">;
export const people: Record<string, P> = {
  marta: { id: "u-marta", name: "marta ribeiro", avatarUrl: "/marta.jpg" },
  tomas: { id: "u-tomas", name: "tomás", avatarUrl: "/tomas.jpg" },
  leo: { id: "u-leo", name: "leo", avatarUrl: "/leo.jpg" },
  sam: { id: "u-sam", name: "sam", avatarUrl: "/sam.jpg" },
  maya: { id: "u-maya", name: "maya", avatarUrl: "/maya.jpg" },
  nadia: { id: "u-nadia", name: "nadia", avatarUrl: null },
  ines: { id: "u-ines", name: "inês", avatarUrl: null },
  joao: { id: "u-joao", name: "joão", avatarUrl: null },
};

export const viewer: Profile = {
  ...people.marta,
  handle: "marta",
  city: "lisbon, portugal",
  skills: ["design", "growth"],
  hours: "6-10",
  plan: "none",
  trialEndsAt: null,
  foundingNumber: 37,
  onboarded: true,
};

const outline = [
  { week: 1, title: "brand + landing" },
  { week: 3, title: "first 10 customers" },
  { week: 9, title: "test with real users" },
  { week: 16, title: "demo day" },
];

let spotN = 0;
function idea(
  slug: string,
  title: string,
  pitch: string,
  owner: P,
  city: string | null,
  members: [P, Idea["members"][number]["skill"]][],
  open: Idea["spots"][number]["skill"][],
  status: Idea["status"] = "open",
): Idea {
  return {
    id: `i-${slug}`,
    slug,
    title,
    pitch,
    city,
    remoteOk: city === null,
    status,
    owner,
    members: [{ user: owner, role: "idea", skill: null }, ...members.map(([user, skill]) => ({ user, role: "member" as const, skill }))],
    spots: [
      ...members.map(([user, skill]) => ({ id: `s${++spotN}`, skill: skill!, filledBy: user })),
      ...open.map((skill) => ({ id: `s${++spotN}`, skill, filledBy: null })),
    ],
    season,
    plan: outline,
    createdAt: iso(-spotN),
  };
}

export const ideas: Idea[] = [
  idea("harvest", "harvest", "a marketplace for small farms to sell direct to restaurants in lisbon.", people.tomas, "lisbon",
    [[people.leo, "development"], [people.sam, "growth"], [people.marta, "design"]], [], "active"),
  idea("route", "route", "carpool planner for night-shift workers.", people.leo, "porto", [[people.maya, "development"]], ["design", "growth"]),
  idea("tide", "tide", "booking and payments for small surf schools.", people.sam, null, [[people.joao, "development"], [people.ines, "growth"]], ["design"]),
  idea("kiln", "kiln", "a shared calendar and payments for ceramic studios.", people.maya, "lisbon", [[people.nadia, "development"]], ["design", "sales"]),
  idea("mesa", "mesa", "staff scheduling for family restaurants, on whatsapp.", people.joao, "porto", [], ["design", "development", "growth"]),
  idea("loop", "loop", "repair-or-replace advice for home appliances.", people.ines, null, [[people.leo, "development"], [people.sam, "growth"]], ["design"]),
  idea("atlas", "atlas", "visa paperwork tracker for remote workers moving to portugal.", people.nadia, "lisbon", [[people.joao, "development"]], ["design", "content"]),
  idea("ledger", "ledger", "simple invoicing for freelance translators.", people.sam, null, [[people.maya, "development"], [people.ines, "sales"]], ["design"]),
  idea("pantry", "pantry", "surplus food drops from bakeries to students.", people.tomas, "coimbra", [[people.nadia, "operations"]], ["design", "development"]),
  idea("cue", "cue", "rehearsal room booking for bands.", people.leo, "lisbon", [[people.joao, "growth"]], ["design"]),
  idea("dock", "dock", "berth booking for small marinas.", people.maya, "faro", [], ["design", "development"]),
  idea("grain", "grain", "film lab ordering and scans for analog photographers.", people.joao, null, [[people.tomas, "development"]], ["design", "growth"]),
  idea("nest", "nest", "co-living room matching for nurses on rotation.", people.ines, "porto", [[people.sam, "growth"], [people.leo, "development"]], ["design"]),
  idea("chalk", "chalk", "climbing gym memberships and route setting log.", people.nadia, "lisbon", [], ["design", "development", "sales"]),
  idea("quinta", "quinta", "wine tasting bookings for small producers in the douro.", people.tomas, "porto", [[people.maya, "development"]], ["design"]),
  idea("tidepool", "tidepool", "volunteer beach clean-ups with company sponsors.", people.sam, null, [[people.ines, "operations"]], ["development"]),
];

const harvest = ideas[0];
let t = 0;
function task(week: number, title: string, owner: P, skill: Task["ownerSkill"], hours: number, dueIn: number, status: Task["status"] = "todo", steps: string[] = []): Task {
  return {
    id: `t${++t}`, ideaId: harvest.id, week, title, owner, ownerSkill: skill, hours, dueOn: date(dueIn), status,
    late: status === "todo" && dueIn < 0,
    steps: steps.map((s, i) => ({ title: s, done: i === 0 })),
  };
}
export const tasks: Task[] = [
  task(3, "logo first pass", people.marta, "design", 3, -1, "done"),
  task(3, "landing hero + sections", people.marta, "design", 2, 1, "todo", ["hero with the farm photo", "how it works, 3 steps", "pricing for restaurants"]),
  task(3, "farm onboarding screens", people.marta, "design", 1, 2),
  task(3, "call 5 farms", people.tomas, null, 2, 0),
  task(3, "pricing page copy", people.tomas, null, 1, -2, "done"),
  task(3, "orders api", people.leo, "development", 4, -1),
  task(3, "stripe test mode", people.leo, "development", 2, 2),
  task(3, "10 restaurant interviews", people.sam, "growth", 3, -1, "done"),
  task(3, "waitlist launch post", people.sam, "growth", 1, -1, "done"),
  task(4, "farm onboarding final", people.marta, "design", 6, 7),
  task(4, "orders api · stripe live", people.leo, "development", 9, 7),
];

export const messages: Message[] = [
  { id: "m1", ideaId: harvest.id, user: people.tomas, body: "got the photos from the quinta 🌾 uploading now", createdAt: iso(-0.2) },
  { id: "m2", ideaId: harvest.id, user: people.marta, body: "perfect, hero goes in today", createdAt: iso(-0.19) },
  { id: "m3", ideaId: harvest.id, user: people.leo, body: "orders api is one day behind, sorry. stripe webhooks were weird", createdAt: iso(-0.1) },
  { id: "m4", ideaId: harvest.id, user: null, body: "moved marta's landing review to thursday so leo can finish the api first. no one else is affected.", createdAt: iso(-0.09) },
  { id: "m5", ideaId: harvest.id, user: people.sam, body: "nice. waitlist post goes out after the landing then", createdAt: iso(-0.05) },
];

export const fundiEvents: FundiEvent[] = [
  { id: "f1", ideaId: harvest.id, kind: "plan", title: "plan for week 04", body: "monday's plan is ready. 11 tasks across 4 people, about 26 hours.", needsAction: true, createdAt: iso(-0.01) },
  { id: "f2", ideaId: harvest.id, kind: "slip", title: "orders api slipped", body: "leo's task blocks marta's farm onboarding and sam's waitlist post.", needsAction: true, createdAt: iso(-0.08),
    payload: { options: [
      { id: "more", title: "give it 2 more days", body: "leo keeps it. onboarding moves to thursday." },
      { id: "split", title: "split it", body: "leo does orders, tomás wires stripe in test mode." },
      { id: "cut", title: "cut scope", body: "manual orders by email for week 04, api in week 05." },
    ] } },
  { id: "f3", ideaId: harvest.id, kind: "follow_up", title: "moved a task", body: "moved marta's landing review to thursday so leo can finish the api.", needsAction: false, createdAt: iso(-0.09) },
  { id: "f4", ideaId: harvest.id, kind: "follow_up", title: "follow-up", body: "reminded leo about the orders api. he replied: \"tomorrow morning\".", needsAction: false, createdAt: iso(-1) },
  { id: "f5", ideaId: harvest.id, kind: "recap", title: "recap", body: "week 02 closed at 92%. i'm sizing your tasks smaller this week.", needsAction: false, createdAt: iso(-3) },
];

export const notifications: Notification[] = [
  { id: "n0", kind: "mention", title: "tomás mentioned you", body: "“hero photo is in files”", href: "/projects/harvest/chat", read: false, createdAt: iso(-0.04), actor: people.tomas },
  { id: "n1", kind: "fundi", fundiKind: "plan", title: "week 04 plan is ready", body: "harvest · approve by monday 12:00", href: "/fundi", read: false, createdAt: iso(-0.01) },
  { id: "n2", kind: "task_late", title: "orders api is 1 day late", body: "leo · harvest", href: "/projects/harvest/tasks", read: false, createdAt: iso(-0.08), actor: people.leo },
  { id: "n3", kind: "checkin", title: "friday check-in opens at 17:00", body: "two minutes. what moved, what's stuck.", href: "/projects/harvest/checkin", read: false, createdAt: iso(-0.3) },
  { id: "n4", kind: "spot_filled", title: "someone joined route", body: "the design spot is still open.", href: "/discover/route", read: true, createdAt: iso(-1.2) },
  { id: "n6", kind: "join", title: "sam joined harvest as growth", body: "say hi", href: "/inbox/joined/harvest/u-sam", read: true, createdAt: iso(-14), actor: people.sam },
  { id: "n5", kind: "seal", title: "seal earned · first team", body: "you joined harvest.", href: "/profile/seals/first_team", read: true, createdAt: iso(-15) },
];

export const sealsEarned = [
  { code: "founding_100", label: "founding 100 · #037", image: "/seals/seal_f100.webp", ideaTitle: null, earnedAt: iso(-20) },
  { code: "first_team", label: "first team", image: "/seals/seal_join.webp", ideaTitle: "harvest", earnedAt: iso(-15) },
  { code: "logo", label: "logo shipped", image: "/seals/seal_design.webp", ideaTitle: "harvest", earnedAt: iso(-2) },
  { code: "checkins", label: "3 check-ins in a row", image: "/seals/seal_checkins.webp", ideaTitle: "harvest", earnedAt: iso(-1) },
];
export const sealsLocked = [
  { code: "landing", label: "landing live", image: "/seals/seal_landing.webp" },
  { code: "customer", label: "first customer", image: "/seals/seal_customer.webp" },
  { code: "demo_day", label: "demo day", image: "/seals/seal_demoday.webp" },
  { code: "full_team", label: "full team", image: "/seals/seal_fullteam.webp" },
];

// Seal catalogue. Seals are earned, never bought; art lives in /public/seals.
// `how` is what the locked tile and the detail sheet say (Figma 07.02 / 07.03).
export const SEALS = {
  founding_100: { label: "founding 100", image: "/seals/seal_f100.webp", how: "be one of the first 100 people on fundador." },
  first_team: { label: "first team", image: "/seals/seal_join.webp", how: "join your first team with your skill." },
  idea: { label: "first idea", image: "/seals/seal_idea.webp", how: "post an idea and open its spots." },
  full_team: { label: "full team", image: "/seals/seal_fullteam.webp", how: "be in a team that fills every spot." },
  checkins: { label: "3 check-ins in a row", image: "/seals/seal_checkins.webp", how: "send your friday check-in 3 weeks in a row." },
  logo: { label: "logo shipped", image: "/seals/seal_design.webp", how: "ship the logo your team uses." },
  dev: { label: "dev", image: "/seals/seal_dev.webp", how: "ship the first working version of your team's product." },
  growth: { label: "growth", image: "/seals/seal_growth.webp", how: "bring your team its first 100 sign-ups." },
  product: { label: "product", image: "/seals/seal_product.webp", how: "write the plan your team builds from." },
  ops: { label: "ops", image: "/seals/seal_ops.webp", how: "set up how your team gets paid and delivers." },
  landing: { label: "landing live", image: "/seals/seal_landing.webp", how: "put your team's landing page live." },
  customer: { label: "first customer", image: "/seals/seal_customer.webp", how: "get your team's first paying customer." },
  demo_day: { label: "demo day", image: "/seals/seal_demoday.webp", how: "present a live product on demo day with your team." },
  phi: { label: "φ", image: "/seals/seal_phi.webp", how: "finish two seasons with every check-in sent." },
} as const;
export type SealCode = keyof typeof SEALS;

export function sealInfo(code: string) {
  return SEALS[code as SealCode] ?? { label: code.replace(/_/g, " "), image: "/seals/seal_phi.webp", how: "" };
}

// Badges are milestone levels shown once as a pop-up, then on the profile (Figma 17.05).
export const BADGES = {
  projects_done: {
    levels: [1, 3, 5, 10, 25],
    title: (n: number) => (n === 1 ? "one for one." : n === 3 ? "three for three." : `${n} for ${n}.`),
    body: (n: number, next: number | null) => `you finished ${n} project${n > 1 ? "s" : ""} with your teams.${next ? ` next: ${next}.` : ""}`,
    label: (n: number) => `${n} project${n > 1 ? "s" : ""} done`,
  },
  weeks_on_time: {
    levels: [2, 4, 8, 12],
    title: (n: number) => `${n} weeks on time.`,
    body: (n: number, next: number | null) => `${n} weeks in a row with your tasks done on time.${next ? ` next: ${next}.` : ""}`,
    label: (n: number) => `${n} weeks on time`,
  },
} as const;
export type BadgeCode = keyof typeof BADGES;

export function badgeCopy(code: string, level: number) {
  const b = BADGES[code as BadgeCode] ?? BADGES.projects_done;
  const next = b.levels.find((l) => l > level) ?? null;
  return { title: b.title(level), body: b.body(level, next), label: b.label(level), levels: [...b.levels] };
}

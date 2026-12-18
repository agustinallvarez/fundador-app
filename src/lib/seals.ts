// Seal catalogue. Seals are earned, never bought; art lives in /public/seals.
export const SEALS = {
  founding_100: { label: "founding 100", image: "/seals/seal_f100.webp" },
  first_team: { label: "first team", image: "/seals/seal_join.webp" },
  idea: { label: "idea posted", image: "/seals/seal_idea.webp" },
  logo: { label: "logo shipped", image: "/seals/seal_design.webp" },
  checkins: { label: "3 check-ins in a row", image: "/seals/seal_checkins.webp" },
  landing: { label: "landing live", image: "/seals/seal_landing.webp" },
  customer: { label: "first customer", image: "/seals/seal_customer.webp" },
  full_team: { label: "full team", image: "/seals/seal_fullteam.webp" },
  demo_day: { label: "demo day", image: "/seals/seal_demoday.webp" },
} as const;

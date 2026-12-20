import "server-only";
import { cookies } from "next/headers";
import { db } from "./data";
import { isDemo } from "./env";
import { finishedProjects, type PaidTier } from "./plans";

// Studio is earned (Agustin, 2026-12-20): it only opens once you've finished a project
// on fundador (your team made it to demo day), and then it's paid from day one.
export const DEMO_STUDIO_COOKIE = "fundador_demo_studio";

export interface StudioAccess {
  unlocked: boolean;
  /** the project that unlocked it, if any */
  via: { slug: string; title: string } | null;
}

export async function studioAccess(): Promise<StudioAccess> {
  if (isDemo && (await cookies()).get(DEMO_STUDIO_COOKIE)?.value === "locked") return { unlocked: false, via: null };
  const [first] = finishedProjects(await db.myProjects());
  return first ? { unlocked: true, via: { slug: first.slug, title: first.title } } : { unlocked: false, via: null };
}

/** Server-side gate for every way into a plan (paywall, billing, /api/stripe/checkout). */
export async function canChoose(tier: PaidTier) {
  if (tier !== "studio") return true;
  const b = await db.billing();
  if (b.subscribedTier === "studio" && b.status !== "canceled") return true; // already there
  return (await studioAccess()).unlocked;
}

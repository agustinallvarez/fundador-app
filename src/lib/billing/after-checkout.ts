import "server-only";
import { db } from "../data";
import { SKILLS, type Skill } from "../types";
import { liveBilling } from "./live";
import { isPaidTier } from "./rules";

/**
 * Where to land after a plan starts (Stripe return or demo):
 * - came from "join" → join the idea, then "you're in" (Figma 20.03 → 02.05)
 * - anything else    → "your 7 days start now" (Figma 13.03)
 */
export async function afterCheckout({ tier, next, sessionId }: { tier: string | null; next: string; sessionId?: string | null }) {
  if (sessionId) {
    try { await liveBilling.confirm(sessionId); } catch { /* the webhook will catch up */ }
  }
  const join = next.match(/^\/discover\/([^/?]+)\/join\?skill=([a-z]+)/);
  if (join && (SKILLS as readonly string[]).includes(join[2])) {
    const res = await db.joinIdea(join[1], join[2] as Skill);
    return res.ok ? `/discover/${join[1]}/joined` : next;
  }
  const q = new URLSearchParams({ ...(isPaidTier(tier) ? { tier } : {}), next });
  return `/billing/started?${q}`;
}

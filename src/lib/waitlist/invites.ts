import "server-only";
import { isDemo, SITE_URL } from "@/lib/env";

// Waitlist waves + 48 h claim (Figma 21). Server-only; called by /api/waitlist/waves (admin + cron)
// and the public /join/[token] page. Demo mode answers with fixed invites so every screen can be seen:
//   /join/demo          → open invite, founding #037
//   /join/demo-expired  → missed wave
//   /join/demo-claimed  → already claimed

export const CLAIM_HOURS = 48;

export type Invite =
  | { state: "open"; email: string; wave: number; founding: boolean; foundingNumber: number | null; expiresAt: string; hoursLeft: number; idea: string | null }
  | { state: "expired"; email: string; wave: number }
  | { state: "claimed"; email: string; founding: boolean; foundingNumber: number | null }
  | { state: "missing" };

const demoInvites: Record<string, Invite> = {
  demo: { state: "open", email: "marta@ribeiro.studio", wave: 1, founding: true, foundingNumber: 37, expiresAt: new Date(Date.now() + 41 * 3600e3).toISOString(), hoursLeft: 41, idea: null },
  "demo-expired": { state: "expired", email: "marta@ribeiro.studio", wave: 1 },
  "demo-claimed": { state: "claimed", email: "marta@ribeiro.studio", founding: true, foundingNumber: 37 },
};

async function service() {
  const { createServiceClient } = await import("@/lib/supabase/server");
  return createServiceClient();
}

export async function getInvite(token: string): Promise<Invite> {
  if (!/^[a-z0-9-]{4,80}$/i.test(token)) return { state: "missing" };
  if (isDemo) return demoInvites[token] ?? { state: "missing" };
  const { data: w } = await (await service())
    .from("waitlist")
    .select("email,status,wave,founding,founding_number,claim_expires_at,idea_text")
    .eq("claim_token", token)
    .maybeSingle();
  if (!w) return { state: "missing" };
  const expired = w.status === "expired" || (w.status === "invited" && new Date(w.claim_expires_at).getTime() < Date.now());
  if (expired) return { state: "expired", email: w.email, wave: w.wave };
  if (w.status === "claimed") return { state: "claimed", email: w.email, founding: w.founding, foundingNumber: w.founding_number };
  if (w.status === "invited") return { state: "open", email: w.email, wave: w.wave, founding: w.founding, foundingNumber: w.founding_number, expiresAt: w.claim_expires_at, hoursLeft: Math.max(1, Math.round((new Date(w.claim_expires_at).getTime() - Date.now()) / 3600e3)), idea: w.idea_text };
  return { state: "missing" };
}

/** Signed-in user claims the invite. Returns the resulting state. */
export async function claimInvite(token: string, userId: string): Promise<Invite["state"]> {
  if (isDemo) return demoInvites[token]?.state === "open" ? "claimed" : (demoInvites[token]?.state ?? "missing");
  const { data, error } = await (await service()).rpc("waitlist_claim", { p_token: token, p_user: userId });
  if (error || !data?.[0]) return "missing";
  return data[0].status === "claimed" ? "claimed" : data[0].status === "expired" ? "expired" : "missing";
}

/** Missed the wave: back in line for the next one. */
export async function requeue(token: string): Promise<boolean> {
  if (isDemo) return token === "demo-expired";
  const { data } = await (await service()).rpc("waitlist_requeue", { p_token: token });
  return data === true;
}

export const claimUrl = (token: string) => `${SITE_URL}/join/${token}`;

/**
 * Open the next wave and email each person their claim link.
 * Email goes through Supabase Auth's invite mail (set its template + SMTP in the Supabase dashboard):
 * it creates the account and lands on /join/[token] signed in.
 */
export async function openWave(size: number, force = false) {
  if (isDemo) return { wave: 1, invited: [{ email: "marta@ribeiro.studio", claimUrl: claimUrl("demo"), founding: true, foundingNumber: 37 }], emailed: 0, errors: [] as string[] };
  const sb = await service();
  const { data, error } = await sb.rpc("waitlist_open_wave", { p_size: size, p_force: force });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { email: string; claim_token: string; wave: number; founding: boolean; founding_number: number | null }[];
  let emailed = 0;
  const errors: string[] = [];
  for (const r of rows) {
    const next = `/join/${r.claim_token}`;
    const redirectTo = `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error: e } = await sb.auth.admin.inviteUserByEmail(r.email, {
      redirectTo,
      data: { claim_token: r.claim_token, founding_number: r.founding_number, wave: r.wave },
    });
    // already has an account: send a magic link to the same place instead
    if (e) {
      const { error: e2 } = await sb.auth.signInWithOtp({ email: r.email, options: { emailRedirectTo: redirectTo, shouldCreateUser: false } });
      if (e2) errors.push(`${r.email}: ${e2.message}`);
      else emailed++;
    } else emailed++;
  }
  return { wave: rows[0]?.wave ?? null, invited: rows.map((r) => ({ email: r.email, claimUrl: claimUrl(r.claim_token), founding: r.founding, foundingNumber: r.founding_number })), emailed, errors };
}

export async function expireInvites(): Promise<number> {
  if (isDemo) return 0;
  const { data } = await (await service()).rpc("waitlist_expire_invites");
  return (data as number) ?? 0;
}

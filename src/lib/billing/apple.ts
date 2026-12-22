import "server-only";
import { createPrivateKey, sign } from "node:crypto";
import { createServiceClient } from "../supabase/server";
import { APPLE_ID, tierFromApple } from "./apple-products";
import { effectiveTier, isPaidTier, type BillingStatus } from "./rules";

// Apple → Supabase. The phone and the notification webhook only give us a transaction id; the state
// always comes from Apple's own API over TLS, so nothing the caller sends is trusted.
const HOSTS = ["https://api.storekit.apple.com", "https://api.storekit-sandbox.apple.com"]; // sandbox: TestFlight + App Review
const BUNDLE = process.env.APNS_TOPIC ?? "com.thefundador.app";

function creds() {
  const issuer = process.env.APPLE_IAP_ISSUER_ID;
  const keyId = process.env.APPLE_IAP_KEY_ID;
  const key = process.env.APPLE_IAP_PRIVATE_KEY?.replace(/\\n/g, "\n");
  return issuer && keyId && key ? { issuer, keyId, key } : null;
}
export const appleBillingConfigured = () => !!creds();

function bearer() {
  const c = creds();
  if (!c) throw new Error("apple billing not configured");
  const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: "ES256", kid: c.keyId, typ: "JWT" })}.${b64({ iss: c.issuer, iat: now, exp: now + 300, aud: "appstoreconnect-v1", bid: BUNDLE })}`;
  return `${body}.${sign("sha256", Buffer.from(body), { key: createPrivateKey(c.key), dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

type Tx = { originalTransactionId?: string; productId?: string; bundleId?: string; appAccountToken?: string; expiresDate?: number; originalPurchaseDate?: number; offerType?: number; price?: number };
type Renewal = { autoRenewStatus?: number; gracePeriodExpiresDate?: number };
type Item = { originalTransactionId: string; status: number; signedTransactionInfo: string; signedRenewalInfo: string };

/** Payload of a JWS without checking its signature: only for ids, or for bodies fetched from Apple. */
export function jwsPayload<T>(jws: string): T | null {
  try {
    return JSON.parse(Buffer.from(jws.split(".")[1], "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

async function fetchStatuses(transactionId: string): Promise<Item[]> {
  for (const host of HOSTS) {
    const res = await fetch(`${host}/inApps/v1/subscriptions/${transactionId}`, { headers: { authorization: `Bearer ${bearer()}` } });
    if (res.ok) {
      const j = (await res.json()) as { bundleId?: string; data?: { lastTransactions?: Item[] }[] };
      if (j.bundleId !== BUNDLE) return [];
      return (j.data ?? []).flatMap((g) => g.lastTransactions ?? []);
    }
    if (res.status !== 404) throw new Error(`app store api ${res.status}`);
  }
  return [];
}

const iso = (ms: number | undefined) => (ms ? new Date(ms).toISOString() : null);

// 1 active · 2 expired · 3 billing retry · 4 grace period · 5 revoked
function mapStatus(status: number, trial: boolean): BillingStatus {
  if (status === 1) return trial ? "trialing" : "active";
  if (status === 3 || status === 4) return "past_due";
  return "canceled";
}

/**
 * Mirror the Apple subscription behind a transaction. `viewerId` is the signed-in member when the phone
 * calls; the webhook has none. Returns true when a subscription of ours was saved.
 */
export async function syncAppleTransaction(transactionId: string, viewerId: string | null) {
  if (!/^\d{1,30}$/.test(transactionId)) return false;
  const sb = createServiceClient();
  let saved = false;
  for (const item of await fetchStatuses(transactionId)) {
    const tx = jwsPayload<Tx>(item.signedTransactionInfo);
    const renewal = jwsPayload<Renewal>(item.signedRenewalInfo);
    const tier = tierFromApple(tx?.productId);
    if (!tx || !tier) continue;
    const id = `${APPLE_ID}${item.originalTransactionId}`;

    // Owner: the account that bought it, for as long as it exists. A purchase without an account
    // (or whose account was deleted) goes to the member restoring it.
    const { data: row } = await sb.from("subscriptions").select("user_id").eq("id", id).maybeSingle();
    let userId: string | null = row?.user_id ?? null;
    if (!userId && tx.appAccountToken) {
      const { data } = await sb.from("profiles").select("id").eq("id", tx.appAccountToken.toLowerCase()).maybeSingle();
      userId = data?.id ?? null;
    }
    userId ??= viewerId;
    if (!userId) continue;

    const trial = tx.offerType === 1;
    const status = mapStatus(item.status, trial);
    const graceUntil = status === "past_due" ? iso(renewal?.gracePeriodExpiresDate ?? tx.expiresDate) : null;
    const { error } = await sb.from("subscriptions").upsert({
      id, user_id: userId, tier, status, price_id: tx.productId,
      trial_ends_at: trial ? iso(tx.expiresDate) : null, current_period_end: iso(tx.expiresDate),
      cancel_at: status !== "canceled" && renewal?.autoRenewStatus === 0 ? iso(tx.expiresDate) : null,
      grace_until: graceUntil, founding: false, updated_at: new Date().toISOString(),
      ...(row ? {} : { created_at: iso(tx.originalPurchaseDate) ?? new Date().toISOString() }),
    });
    if (error) throw new Error(`apple subscription: ${error.message}`);

    // an ended Apple plan never switches off one that is still paid on the web
    let plan = effectiveTier({ tier, status, graceUntil });
    if (plan === "none") {
      const { data: other } = await sb.from("subscriptions").select("tier").eq("user_id", userId).neq("id", id).in("status", ["trialing", "active"]).limit(1).maybeSingle();
      if (isPaidTier(other?.tier)) plan = other.tier;
    }
    const { error: e2 } = await sb.from("profiles").update({ plan, ...(trial ? { trial_used: true } : {}) }).eq("id", userId);
    if (e2) throw new Error(`apple plan: ${e2.message}`);
    saved ||= !viewerId || userId === viewerId;
  }
  return saved;
}

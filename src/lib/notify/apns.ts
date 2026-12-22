import "server-only";
import { createPrivateKey, sign } from "node:crypto";

// iPhone push straight to Apple (the shell registers APNs tokens, not FCM ones).
// Needs the .p8 key from the Apple Developer account. No SDK: an ES256 provider token.
let cached: { jwt: string; at: number } | null = null;

function creds() {
  const keyId = process.env.APNS_KEY_ID;
  const teamId = process.env.APPLE_TEAM_ID;
  const key = process.env.APNS_PRIVATE_KEY?.replace(/\\n/g, "\n");
  return keyId && teamId && key ? { keyId, teamId, key } : null;
}
export const apnsConfigured = () => !!creds();

function providerToken(c: NonNullable<ReturnType<typeof creds>>) {
  // Apple wants the same token reused for 20 to 60 minutes
  if (cached && Date.now() - cached.at < 40 * 60_000) return cached.jwt;
  const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const body = `${b64({ alg: "ES256", kid: c.keyId })}.${b64({ iss: c.teamId, iat: Math.floor(Date.now() / 1000) })}`;
  const sig = sign("sha256", Buffer.from(body), { key: createPrivateKey(c.key), dsaEncoding: "ieee-p1363" });
  cached = { jwt: `${body}.${sig.toString("base64url")}`, at: Date.now() };
  return cached.jwt;
}

/** Returns "ok", "gone" (drop the token) or "error". `href` is what the native bridge opens on tap. */
export async function sendApns(token: string, msg: { title: string; body: string; href: string; tag?: string }) {
  const c = creds();
  if (!c || !/^[0-9a-f]+$/i.test(token)) return "error" as const;
  // builds run from Xcode use the sandbox: APNS_HOST=api.sandbox.push.apple.com
  const res = await fetch(`https://${process.env.APNS_HOST ?? "api.push.apple.com"}/3/device/${token}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${providerToken(c)}`,
      "apns-topic": process.env.APNS_TOPIC ?? "com.thefundador.app",
      "apns-push-type": "alert",
      ...(msg.tag ? { "apns-collapse-id": msg.tag.slice(0, 64) } : {}),
    },
    body: JSON.stringify({ aps: { alert: { title: msg.title, body: msg.body }, sound: "default" }, href: msg.href }),
  });
  if (res.ok) return "ok" as const;
  const reason = ((await res.json().catch(() => null)) as { reason?: string } | null)?.reason;
  if (res.status === 410 || reason === "BadDeviceToken") return "gone" as const;
  console.error("apns", res.status, reason);
  return "error" as const;
}

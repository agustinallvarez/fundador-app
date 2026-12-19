import "server-only";
import { createSign } from "node:crypto";

// Native push for the Capacitor shell (tokens in `push_tokens`) through FCM HTTP v1.
// iOS goes through FCM too once the APNs key is uploaded to Firebase. No SDK: a service-account JWT.
let cached: { token: string; exp: number } | null = null;

function creds() {
  const projectId = process.env.FCM_PROJECT_ID;
  const clientEmail = process.env.FCM_CLIENT_EMAIL;
  const privateKey = process.env.FCM_PRIVATE_KEY?.replace(/\\n/g, "\n");
  return projectId && clientEmail && privateKey ? { projectId, clientEmail, privateKey } : null;
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

async function accessToken(clientEmail: string, privateKey: string) {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({ iss: clientEmail, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(privateKey);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error(`fcm auth ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

export const fcmConfigured = () => !!creds();

/** Returns "ok", "gone" (drop the token) or "error". `href` is what the native bridge opens on tap. */
export async function sendFcm(token: string, msg: { title: string; body: string; href: string; tag?: string }) {
  const c = creds();
  if (!c) return "error" as const;
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${c.projectId}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken(c.clientEmail, c.privateKey)}`, "content-type": "application/json" },
    body: JSON.stringify({
      message: {
        token,
        notification: { title: msg.title, body: msg.body },
        data: { href: msg.href },
        android: { notification: { tag: msg.tag } },
        apns: { headers: msg.tag ? { "apns-collapse-id": msg.tag.slice(0, 64) } : {} },
      },
    }),
  });
  if (res.ok) return "ok" as const;
  return res.status === 404 || res.status === 400 ? ("gone" as const) : ("error" as const);
}

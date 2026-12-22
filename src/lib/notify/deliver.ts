import "server-only";
import * as webpush from "web-push";
import { createServiceClient } from "../supabase/server";
import { prefsFromRow } from "../data/supabase-inbox";
import { SITE_URL } from "../env";
import { sendEmail, layout } from "./email";
import { apnsConfigured, sendApns } from "./apns";
import { fcmConfigured, sendFcm } from "./fcm";
import { pushPayload, shouldEmailNow, shouldPush } from "./rules";
import type { Notification } from "../types";

let vapidReady = false;
function vapid() {
  if (vapidReady) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:hello@thefundador.com", pub, priv);
  vapidReady = true;
  return true;
}

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Deliver one inbox notification to the person's devices and, for the few kinds
 * that can't wait (wave invites), their email. Called by the notifications webhook.
 */
export async function deliver(notificationId: string) {
  const sb = createServiceClient();
  const { data: n } = await sb.from("notifications").select("*").eq("id", notificationId).maybeSingle();
  if (!n || n.pushed_at) return { skipped: "missing_or_done" };
  const { data: prefRow } = await sb.from("notification_prefs").select("*").eq("user_id", n.user_id).maybeSingle();
  const prefs = prefsFromRow(prefRow);
  const note: Pick<Notification, "id" | "kind" | "title" | "body" | "href" | "fundiKind"> = {
    id: n.id, kind: n.kind, title: n.title, body: n.body, href: n.href, fundiKind: n.fundi_kind,
  };

  let pushed = 0;
  if (shouldPush(note, prefs) && vapid()) {
    const { data: subs } = await sb.from("push_subscriptions").select("*").eq("user_id", n.user_id);
    const payload = JSON.stringify(pushPayload(note));
    await Promise.all((subs ?? []).map(async (s: Row) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 12 });
        pushed++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      }
    }));
  }

  // native shell (Capacitor) tokens: iPhone through Apple, Android through FCM
  if (shouldPush(note, prefs) && (apnsConfigured() || fcmConfigured())) {
    const { data: tokens } = await sb.from("push_tokens").select("token, platform").eq("user_id", n.user_id);
    const p = pushPayload(note);
    await Promise.all((tokens ?? []).map(async (t: Row) => {
      const [on, send] = t.platform === "ios" ? [apnsConfigured(), sendApns] as const : [fcmConfigured(), sendFcm] as const;
      if (!on) return;
      const r = await send(t.token, { title: p.title, body: p.body, href: p.url, tag: p.tag }).catch(() => "error" as const);
      if (r === "ok") pushed++;
      if (r === "gone") await sb.from("push_tokens").delete().eq("token", t.token);
    }));
  }

  let emailed = false;
  if (shouldEmailNow(note)) {
    const { data: p } = await sb.from("profiles").select("email").eq("id", n.user_id).single();
    if (p?.email) {
      const url = `${SITE_URL}${n.href ?? "/inbox"}`;
      const r = await sendEmail({ to: p.email, subject: n.title, text: `${n.body ?? ""}\n${url}`, html: layout(n.title, n.body ?? "", { label: "open fundador", url }) });
      emailed = r.ok;
    }
  }

  await sb.from("notifications").update({ pushed_at: new Date().toISOString(), ...(emailed ? { emailed_at: new Date().toISOString() } : {}) }).eq("id", n.id);
  return { pushed, emailed };
}

/** Daily / weekly digest of unread inbox items. Runs from /api/cron/digest. */
export async function sendDigests(now = new Date()) {
  const sb = createServiceClient();
  const isMonday = now.getUTCDay() === 1;
  const { data: rows } = await sb.from("notification_prefs").select("user_id, email_digest, last_digest_at").neq("email_digest", "off");
  let sent = 0;
  for (const r of rows ?? []) {
    if (r.email_digest === "weekly" && !isMonday) continue;
    const since = r.last_digest_at ?? new Date(now.getTime() - 7 * 864e5).toISOString();
    const { data: items } = await sb.from("notifications").select("title, body, kind").eq("user_id", r.user_id)
      .is("read_at", null).is("emailed_at", null).gte("created_at", since).not("kind", "in", "(seal,badge)").order("created_at", { ascending: false }).limit(8);
    if (!items?.length) continue;
    const { data: p } = await sb.from("profiles").select("email, name").eq("id", r.user_id).single();
    if (!p?.email) continue;
    const title = `${items.length} thing${items.length > 1 ? "s" : ""} from your team`;
    const text = items.map((i) => `· ${i.title}${i.body ? ` — ${i.body}` : ""}`).join("\n");
    const res = await sendEmail({ to: p.email, subject: title, text, html: layout(title, text, { label: "open inbox", url: `${SITE_URL}/inbox` }) });
    if (res.ok) {
      sent++;
      await sb.from("notification_prefs").update({ last_digest_at: now.toISOString() }).eq("user_id", r.user_id);
    }
  }
  return { sent };
}

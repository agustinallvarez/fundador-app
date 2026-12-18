"use client";
import { savePush } from "@/app/inbox-actions";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

async function native() {
  const { Capacitor } = await import("@capacitor/core");
  if (!Capacitor.isNativePlatform()) return null;
  const { PushNotifications } = await import("@capacitor/push-notifications");
  return PushNotifications;
}

export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/**
 * "turn on" → the system prompt (Figma 17.02) → save this device.
 * Returns the final state. Saying no is fine: the inbox still works.
 */
export async function enablePush(): Promise<"on" | "denied" | "unsupported"> {
  const PN = await native();
  if (PN) {
    // iOS/Android shell: the system prompt (17.02); NativeBridge saves the token on "registration"
    let perm = await PN.checkPermissions();
    if (perm.receive === "prompt" || perm.receive === "prompt-with-rationale") perm = await PN.requestPermissions();
    await savePush(null);
    if (perm.receive !== "granted") return "denied";
    await PN.register();
    return "on";
  }
  if (!pushSupported()) {
    await savePush(null);
    return "unsupported";
  }
  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
    await savePush(null);
    return "denied";
  }
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  if (!KEY) {
    // no VAPID key configured (demo / local): remember the answer only
    await savePush(null);
    return "on";
  }
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(KEY) }));
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await savePush({ endpoint: json.endpoint, keys: json.keys, userAgent: navigator.userAgent.slice(0, 200) });
  return "on";
}

export async function disablePush() {
  const PN = await native();
  if (PN) {
    await PN.unregister();
    return;
  }
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await savePush(null, sub.endpoint);
    await sub.unsubscribe();
  }
}

export async function pushState(): Promise<"on" | "off" | "denied" | "unsupported"> {
  const PN = await native();
  if (PN) {
    const { receive } = await PN.checkPermissions();
    return receive === "granted" ? "on" : receive === "denied" ? "denied" : "off";
  }
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "off";
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  return (await reg?.pushManager.getSubscription()) || !KEY ? "on" : "off";
}

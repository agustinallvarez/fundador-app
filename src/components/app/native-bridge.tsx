"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";

/**
 * Runs only inside the iOS/Android shell: refreshes the push token if permission was given, opens the right
 * screen when a notification is tapped, and wires the Android back button.
 */
export function NativeBridge() {
  const router = useRouter();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const cleanups: (() => void)[] = [];
    (async () => {
      const { PushNotifications } = await import("@capacitor/push-notifications");
      const { App } = await import("@capacitor/app");

      const reg = await PushNotifications.addListener("registration", ({ value }) => {
        fetch("/api/push/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token: value, platform: Capacitor.getPlatform() }),
        }).catch(() => {});
      });
      const tap = await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
        const href = notification.data?.href;
        if (typeof href === "string" && href.startsWith("/")) router.push(href);
      });
      const back = await App.addListener("backButton", ({ canGoBack }) => (canGoBack ? window.history.back() : App.minimizeApp()));
      cleanups.push(() => reg.remove(), () => tap.remove(), () => back.remove());

      // never ask on launch: the ask comes after the first-team seal (/inbox/allow, components/inbox/push.ts).
      // if they already said yes, refresh the token.
      const perm = await PushNotifications.checkPermissions();
      if (perm.receive === "granted") await PushNotifications.register();
    })();
    return () => cleanups.forEach((fn) => fn());
  }, [router]);
  return null;
}

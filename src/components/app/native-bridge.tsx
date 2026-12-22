"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { Store, syncPurchases } from "@/lib/store";

/**
 * Runs only inside the iOS/Android shell: refreshes the push token if permission was given, opens the right
 * screen when a notification is tapped, and wires the Android back button.
 */
export function NativeBridge() {
  const router = useRouter();
  const path = usePathname();
  // black screens (fundi, demo day) need a white status bar
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    import("@capacitor/status-bar").then(({ StatusBar, Style }) =>
      StatusBar.setStyle({ style: document.querySelector("main .dark-surface") ? Style.Dark : Style.Light })).catch(() => {});
  }, [path]);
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

      if (Capacitor.getPlatform() === "ios") {
        // renewals and purchases that finished outside the paywall (approved later, app closed halfway)
        const sync = (ids: string[]) => syncPurchases(ids).then((ok) => ok && router.refresh()).catch(() => {});
        const tx = await Store.addListener("transaction", ({ id }) => void sync([id]));
        cleanups.push(() => tx.remove());
        void Store.unfinished().then(({ ids }) => sync(ids)).catch(() => {});
      }

      // never ask on launch: the ask comes after the first-team seal (/inbox/allow, components/inbox/push.ts).
      // if they already said yes, refresh the token.
      const perm = await PushNotifications.checkPermissions();
      if (perm.receive === "granted") await PushNotifications.register();
    })();
    return () => cleanups.forEach((fn) => fn());
  }, [router]);
  return null;
}

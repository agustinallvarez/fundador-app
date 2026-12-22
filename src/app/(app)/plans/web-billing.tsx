"use client";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";

/** Native shell: membership is handled on the web. Opens the system browser when linking out is allowed. */
export function WebBilling({ canLink, webUrl }: { canLink: boolean; webUrl: string }) {
  return (
    <div className="mt-8 rounded-card bg-fog p-5">
      <p className="text-[15px] font-medium">your membership isn&apos;t active on this account yet.</p>
      <p className="t-small mt-1 text-grey">fundador is a paid community. once your membership is active, sign in here with the same account and everything unlocks.</p>
      {canLink && (
        <Button
          className="mt-4"
          onClick={async () => {
            if (Capacitor.isNativePlatform()) {
              const { Browser } = await import("@capacitor/browser");
              await Browser.open({ url: webUrl });
            } else window.open(webUrl, "_blank");
          }}
        >
          continue on thefundador.com
        </Button>
      )}
    </div>
  );
}

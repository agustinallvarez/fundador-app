import { db } from "@/lib/data";
import { TopBar } from "@/components/app/top-bar";
import { FundiNote } from "@/components/ui/fundi-note";
import { SettingsForm } from "./form";

export const metadata = { title: "notifications" };

// Figma 17.04 (+ 08.03). Every type can be turned off; quiet hours 22:00–8:00 by default.
// Fundi follow-ups can be snoozed, never muted. That's how teams finish.
export default async function NotificationSettings() {
  const prefs = await db.notificationPrefs();
  return (
    <div>
      <TopBar back="/inbox" title="notifications" />
      <div className="px-5 pb-10 lg:px-10">
        <SettingsForm initial={prefs} />
        <FundiNote className="mt-8">fundi follow-ups can be snoozed, not muted. that&apos;s how teams finish.</FundiNote>
      </div>
    </div>
  );
}

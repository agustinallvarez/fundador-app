import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Sidebar, TabBar } from "@/components/app/nav";
import { NativeBridge } from "@/components/app/native-bridge";
import { Celebration } from "@/components/inbox/celebration";
import { LiveRefresh } from "@/components/inbox/live";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await db.viewer();
  if (!viewer) redirect("/welcome");
  if (viewer.isAdult === false) redirect("/signin/age?next=/onboarding"); // 18+ asked once, at sign-up
  if (!viewer.onboarded) redirect("/onboarding");
  const [notifications, celebration, prefs] = await Promise.all([db.notifications(), db.pendingCelebration(), db.notificationPrefs()]);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <div className="min-h-dvh lg:pl-[232px]">
      <Sidebar unread={unread} viewer={viewer} />
      <main className="mx-auto max-w-[480px] pb-[84px] lg:max-w-[880px] lg:pb-10">{children}</main>
      <TabBar unread={unread} />
      {celebration && <Celebration key={celebration.id} item={celebration} askPush={!prefs.pushAsked} />}
      <LiveRefresh table="notifications" filter={`user_id=eq.${viewer.id}`} pollMs={0} />
      <NativeBridge />
    </div>
  );
}

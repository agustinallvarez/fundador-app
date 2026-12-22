import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { daysUntil, seasonWeek } from "@/lib/season";
import { AppShell, Sidebar, TabBar, type SeasonMini } from "@/components/app/nav";
import { BillingStrip } from "@/components/billing/billing-strip";
import { NativeBridge } from "@/components/app/native-bridge";
import { Celebration } from "@/components/inbox/celebration";
import { LiveRefresh } from "@/components/inbox/live";
import { RouteTransition } from "@/components/app/route-transition";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await db.viewer();
  if (!viewer) redirect("/welcome");
  if (viewer.isAdult === false) redirect("/signin/age?next=/onboarding"); // 18+ asked once, at sign-up
  if (!viewer.onboarded) redirect("/onboarding");
  const [notifications, projects, celebration, prefs] = await Promise.all([db.notifications(), db.myProjects(), db.pendingCelebration(), db.notificationPrefs()]);
  const unread = notifications.filter((n) => !n.read).length;
  const s = projects.find((p) => p.season)?.season ?? null;
  const season: SeasonMini = s
    ? { name: s.name, week: Math.max(1, seasonWeek(s)), weeks: s.weeks, demoInDays: daysUntil(s.demoDay) }
    : null;
  return (
    <AppShell>
      <Sidebar unread={unread} viewer={viewer} season={season} />
      <BillingStrip />
      {/* mobile: one 480 column. desktop (Figma 11): full canvas next to the 240 sidebar, 40 gutters, max 1200. */}
      <main className="mx-auto max-w-[480px] pb-[calc(84px+env(safe-area-inset-bottom))] lg:mx-0 lg:max-w-[1200px] lg:pb-10"><RouteTransition>{children}</RouteTransition></main>
      <TabBar unread={unread} />
      {celebration && <Celebration key={celebration.id} item={celebration} askPush={!prefs.pushAsked} />}
      <LiveRefresh table="notifications" filter={`user_id=eq.${viewer.id}`} pollMs={0} />
      <NativeBridge />
    </AppShell>
  );
}

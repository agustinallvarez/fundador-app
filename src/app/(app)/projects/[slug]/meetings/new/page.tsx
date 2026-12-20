import { db } from "@/lib/data";
import { isDemo } from "@/lib/env";
import { TopBar } from "@/components/app/top-bar";
import { accountReady } from "@/lib/meetings/providers";
import { CALENDAR_ACCOUNTS } from "@/lib/meetings/types";
import { loadProject } from "../../data";
import { NewMeetingForm } from "./form";

// Propose a meeting in a few taps: what, how long, which days, which times, where.
export default async function NewMeeting({ params, searchParams }: PageProps<"/projects/[slug]/meetings/new">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea } = await loadProject(slug);
  const connections = await db.calendarConnections();
  const ready = Object.fromEntries(CALENDAR_ACCOUNTS.map((a) => [a, isDemo || accountReady(a)]));
  const notice = typeof sp.connected === "string" ? `${sp.connected} connected.` : typeof sp.calendar_error === "string" ? "that didn't connect. try again, or pick another option." : null;
  return (
    <div className="lg:max-w-[760px]">
      <TopBar back={`/projects/${slug}/meetings`} title="new meeting" close />
      <NewMeetingForm slug={slug} team={idea.members.map((m) => m.user)} connections={connections} ready={ready} notice={notice} />
    </div>
  );
}

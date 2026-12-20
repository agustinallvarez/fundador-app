import Link from "next/link";
import { db } from "@/lib/data";
import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { T } from "@/components/app/route-transition";
import { loadProject } from "../data";
import { isPast, MeetingRow } from "./bits";

// Team meetings: what needs your answer, what's coming up, what's waiting on others.
export default async function Meetings({ params }: PageProps<"/projects/[slug]/meetings">) {
  const { slug } = await params;
  const { idea, viewer } = await loadProject(slug);
  const [all, connections] = await Promise.all([db.meetings(idea.id), db.calendarConnections()]);
  const n = idea.members.length;
  const live = all.filter((m) => m.status !== "canceled");
  const answer = live.filter((m) => m.status === "polling" && !m.answered.includes(viewer.id));
  const waiting = live.filter((m) => m.status === "polling" && m.answered.includes(viewer.id));
  const upcoming = live.filter((m) => m.status === "confirmed" && !isPast(m)).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!));
  const past = live.filter((m) => m.status === "confirmed" && isPast(m)).sort((a, b) => b.startsAt!.localeCompare(a.startsAt!)).slice(0, 5);
  const row = (m: (typeof all)[number]) => <MeetingRow key={m.id} m={m} slug={slug} viewerId={viewer.id} members={n} />;

  return (
    <div className="pb-16 lg:max-w-[880px]">
      <TopBar back={`/projects/${slug}`} title="meetings" right={<Link href={`/projects/${slug}/meetings/new`} transitionTypes={T.forward} className="t-small px-2 font-medium text-cobalt lg:hidden">new</Link>} />
      <div className="px-5 lg:px-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <Label tone="cobalt">{idea.title} · {n} people</Label>
            <h1 className="t-title mt-1 lg:t-display">meetings</h1>
            <p className="t-small mt-2 max-w-[520px] text-grey">propose a day and a few times. everyone ticks what works, the time everyone can make is set on its own, and it lands in each person&apos;s calendar with the call link.</p>
          </div>
          <div className="hidden shrink-0 lg:block"><ButtonLink href={`/projects/${slug}/meetings/new`} size="sm" className="h-10! px-5!">new meeting</ButtonLink></div>
        </div>

        {answer.length > 0 && <Section label="needs your answer">{answer.map(row)}</Section>}
        <Section label="coming up">
          {upcoming.map(row)}
          {!upcoming.length && (
            <Link href={`/projects/${slug}/meetings/new`} transitionTypes={T.forward} className="group flex items-center gap-4 rounded-card border border-dashed border-line p-4 hover:border-cobalt">
              <span className="grid size-12 place-items-center rounded-[12px] border border-dashed border-cobalt text-[20px] text-cobalt">+</span>
              <div className="flex-1"><p className="text-[15px] font-medium">nothing set yet</p><p className="t-label text-grey">propose a few times · takes 30 seconds</p></div>
              <span className="nudge text-cobalt">→</span>
            </Link>
          )}
        </Section>
        {waiting.length > 0 && <Section label="waiting on the team">{waiting.map(row)}</Section>}
        {past.length > 0 && <Section label="past">{past.map(row)}</Section>}

        {!connections.length && (
          <Link href="/settings?s=calendars" className="group mt-8 flex items-center justify-between gap-4 rounded-card bg-fog p-4">
            <div>
              <p className="text-[14px] font-medium">get meetings in your calendar on their own</p>
              <p className="t-label text-grey">connect google, outlook or zoom · or subscribe once from apple calendar</p>
            </div>
            <span className="nudge text-cobalt">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <Label>{label}</Label>
      <div className="stagger mt-2 space-y-2">{children}</div>
    </section>
  );
}

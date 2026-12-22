import Link from "next/link";
import { clsx } from "clsx";
import { db } from "@/lib/data";
import { daysToDemoDay, pad, phaseOf, phases, seasonLength, shortDate } from "@/lib/season";
import { Label, WeekBar } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { NoSeason } from "../no-season";
import { loadProject } from "../data";

const PHASE_LABEL = { kickoff: "kickoff", build: "build", test: "test", launch: "launch" } as const;

// Figma 06.01 · season hub: phase, week, countdown to demo day, what's coming.
export default async function SeasonHub({ params, searchParams }: PageProps<"/projects/[slug]/season">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea, week } = await loadProject(slug);
  if (!idea.season) return <NoSeason slug={slug} />;
  const s = idea.season;
  const demo = await db.demoDay(idea.id);
  const current = phaseOf(week, s);
  const base = `/projects/${slug}`;
  const total = seasonLength(s);
  const days = daysToDemoDay(s);
  const coming = [
    { title: "mid-season check", meta: `week ${pad(Math.ceil(s.weeks / 3))} · fundi reviews every team`, show: week <= Math.ceil(s.weeks / 3) },
    { title: "test with real users", meta: `week ${pad(phases(s)[2].from)} · fundi plans the test`, show: week < phases(s)[2].from },
    { title: "demo slots open", meta: `until week ${demo.changeableUntilWeek} · first come, first served`, show: week <= demo.changeableUntilWeek },
    { title: "rehearsal with fundi", meta: `week ${pad(total - 1)} · timed run-through`, show: true, href: `${base}/demo-day/rehearse` },
  ].filter((c) => c.show);

  return (
    <div>
      <TopBar back={base} title={s.name} />
      <div className="px-5 pb-10 lg:px-10">
        {sp.booked && <p className="anim-rise t-small mb-4 rounded-card bg-mint-tint px-4 py-3 text-[#0d6b43]">slot booked: {sp.booked} lisbon time. you can change it until week {demo.changeableUntilWeek}.</p>}
        <Label>{s.weeks} weeks to build + demo day</Label>
        <h1 className="t-title mt-1">week {pad(week)} of {week <= s.weeks ? s.weeks : total}</h1>
        <div className="mt-3"><WeekBar week={week} weeks={total} /></div>
        <div className="mt-3 grid grid-cols-4">
          {phases(s).map((p) => (
            <div key={p.id}>
              <p className={clsx("text-[13px]", p.id === current ? "text-cobalt" : "text-ink/70")}>{PHASE_LABEL[p.id]}</p>
              <p className="t-label text-grey">wk {p.from === p.to ? p.from : `${p.from}-${p.to}`}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-card bg-cobalt p-5 text-white">
          <div className="flex items-start justify-between">
            <Label tone="white">demo day</Label>
            <Link href={`${base}/demo-day`} className="rounded-pill bg-white px-4 py-2 text-[13px] font-medium text-ink">{demo.mySlot ? "change slot" : "book slot"}</Link>
          </div>
          <p className="t-display mt-1">{demo.live ? "today" : `${days} days`}</p>
          <p className="t-label mt-2 text-white/80">week {demo.week} · {demo.mySlot ?? "18:00"} lisbon · online · {shortDate(s.demoDay)}</p>
        </div>
        {demo.live && <Link href={`${base}/demo-day/live`} className="mt-2 block rounded-card bg-night p-4 text-white"><span className="t-label text-red">● live</span> <span className="text-[14px]">watch demo day →</span></Link>}

        <Label className="mt-6">coming up</Label>
        <div className="mt-1">
          {coming.map((c) => (
            <Link key={c.title} href={c.href ?? "#"} className="flex items-center gap-3 border-b border-line py-3">
              <span className="grid size-6 place-items-center rounded-[6px] border border-cobalt text-cobalt"><span className="size-1.5 rounded-full bg-cobalt" /></span>
              <div className="flex-1"><p className="text-[14px]">{c.title}</p><p className="t-label text-grey">{c.meta}</p></div>
              <span className="text-grey">›</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

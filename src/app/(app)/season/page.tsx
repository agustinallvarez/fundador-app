import Link from "next/link";
import { db } from "@/lib/data";
import { isDemo } from "@/lib/env";
import { daysToDemoDay, seasonWeek, shortDate } from "@/lib/season";
import { Label, WeekBar } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";

// Figma 21.08 · season i is forming: opens at 100 members, then waves of 20–30 a week.
// Once it runs, the same page shows where the season stands.
export default async function SeasonPage({ searchParams }: PageProps<"/season">) {
  const sp = await searchParams;
  const o = await db.seasonOverview();
  if (!o) return (
    <div>
      <TopBar back="/projects" title="season i" />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">season i · forming</Label>
        <h1 className="t-title mt-1">the first season starts soon.</h1>
        <p className="t-small mt-2 text-grey">season i opens when the first 100 builders are in. then every team gets 8 to 12 weeks to build, and demo day lands between week 12 and 16.</p>
        <ButtonLink href="/discover" className="mt-6">find a team</ButtonLink>
      </div>
    </div>
  );
  const forming = !o.started || (isDemo && sp.view === "forming");
  const week = seasonWeek(o.season);
  return (
    <div>
      <TopBar back="/projects" title={o.season.name} />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">{forming ? `opens at ${o.opensAt} members` : `week ${week} · demo day in ${daysToDemoDay(o.season)} days`}</Label>
        <h1 className="t-title mt-1">{o.season.name}</h1>
        <div className="mt-5 grid grid-cols-3 rounded-card bg-night p-5 text-white">
          {(forming
            ? [[o.membersIn, "members in"], [Math.max(0, o.opensAt - o.membersIn), "to go"], [o.ideasReady, "ideas ready"]]
            : [[o.ideasReady, "teams"], [o.fullTeams, "full teams"], [o.openSpots, "open spots"]]
          ).map(([v, l]) => (
            <div key={String(l)}><p className="text-[36px] font-medium leading-none tracking-tight">{v}</p><Label tone="white" className="mt-1">{l}</Label></div>
          ))}
        </div>
        {forming ? (
          <div className="mt-5 grid grid-cols-3">
            {[[o.teamsForming, "teams forming"], [o.fullTeams, "full teams"], [o.openSpots, "open spots"]].map(([v, l]) => (
              <div key={String(l)}><p className="text-[24px] font-medium tracking-tight">{v}</p><Label>{l}</Label></div>
            ))}
          </div>
        ) : (
          <div className="mt-5"><WeekBar week={week} weeks={o.season.demoDayWeek ?? 16} /><Label className="mt-2">demo day {shortDate(o.season.demoDay)} · week {o.season.demoDayWeek ?? 16} · live online</Label></div>
        )}
        <Label className="mt-6">waves</Label>
        {o.waves.map((w) => (
          <div key={w.n} className="flex items-center justify-between border-b border-line py-3">
            <div><p className="text-[14px]">wave {w.n}</p><Label>{w.label}</Label></div>
            <span className={`t-label ${w.status === "open" ? "text-cobalt" : "text-grey"}`}>{w.status}</span>
          </div>
        ))}
        <div className="mt-8 space-y-2">
          <ButtonLink href="/discover">{forming ? "see the ideas waiting" : "see open spots"}</ButtonLink>
          {isDemo && <Link href={forming ? "/season" : "/season?view=forming"} className="t-label block text-center text-grey">demo: show {forming ? "running" : "forming"} view</Link>}
        </div>
      </div>
    </div>
  );
}

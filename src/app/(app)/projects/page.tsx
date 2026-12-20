import Link from "next/link";
import { db } from "@/lib/data";
import { hasPlan, canPost } from "@/lib/plans";
import { demoDayPassed, isPaused, projectWeek, weekLabel, weekday } from "@/lib/season";
import { splitEquity } from "@/lib/projects/rules";
import { Avatar, AvatarStack, Chip, Label, WeekBar } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { IconPlus } from "@/components/ui/icons";
import { T } from "@/components/app/route-transition";

export const metadata = { title: "projects" };

export default async function Projects({ searchParams }: PageProps<"/projects">) {
  const sp = await searchParams;
  const viewer = (await db.viewer())!;
  const projects = await db.myProjects();
  const done = (p: (typeof projects)[number]) => p.status === "launched" || p.status === "archived";
  const active = projects.filter((p) => !done(p));
  const finished = projects.filter(done);

  if (!projects.length) {
    return (
      <div className="px-5 pt-6 lg:px-10 lg:pt-10">
        <h1 className="t-title">projects</h1>
        <div className="flex flex-col items-center py-16 text-center">
          <div className="grid size-28 place-items-center rounded-full border border-dashed border-mint"><span className="size-16 rounded-full border border-mint" /></div>
          <p className="t-h2 mt-8">no team yet.</p>
          <p className="t-small mt-2 max-w-[260px] text-grey">ideas in discover need your skill. {hasPlan(viewer.plan) ? "pick one and join." : "pick a plan to join one."}</p>
          <div className="mt-6 w-full max-w-[300px] space-y-2">
            <ButtonLink href="/discover" variant="secondary">see the ideas</ButtonLink>
            {!hasPlan(viewer.plan) && <ButtonLink href="/plans?for=projects">start 7 days free</ButtonLink>}
          </div>
        </div>
      </div>
    );
  }

  const tasksByIdea = await Promise.all(active.map((p) => db.tasks(p.id)));

  return (
    <div className="px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex items-start justify-between">
        <div>
          <Label tone="cobalt">{active.length} team{active.length === 1 ? "" : "s"} · {viewer.plan === "none" ? "no plan" : viewer.plan}</Label>
          <h1 className="t-title mt-1">projects</h1>
        </div>
        <Link href="/profile" className="lg:hidden"><Avatar src={viewer.avatarUrl} name={viewer.name} size={34} /></Link>
      </div>

      {sp.left && <p className="anim-rise t-small mt-4 rounded-card bg-fog px-4 py-3 text-grey">you left the team. your vested part stays yours.</p>}
      <div className="stagger mt-5 grid gap-3 lg:grid-cols-2">
        {active.map((p, i) => {
          const week = Math.max(1, projectWeek(p));
          const wrapped = demoDayPassed(p.season);
          const late = tasksByIdea[i].filter((t) => t.late).length;
          const me = p.members.find((m) => m.user.id === viewer.id);
          const mine = tasksByIdea[i].filter((t) => t.owner?.id === viewer.id && t.status === "todo");
          const next = mine.find((t) => t.late) ?? mine[0];
          return (
            <Link key={p.id} href={`/projects/${p.slug}`} transitionTypes={T.forward} className={`group block rounded-card border bg-white p-4 lg:p-5 ${i === 0 ? "border-cobalt" : "border-line"}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[19px] font-medium leading-tight tracking-[-0.03em] transition-colors group-hover:text-cobalt">{p.title}</p>
                  <p className="t-label text-grey">{me?.role === "idea" ? "idea · leader" : me?.skill} · {splitEquity(p.members.length)}%</p>
                </div>
                {wrapped ? <Chip tone="dark">demo day done · vote</Chip> : isPaused(p) ? <Chip tone="cobalt">paused</Chip> : late ? <Chip tone="red">● {late} late task{late > 1 ? "s" : ""}</Chip> : <Chip tone="mint" live>on track</Chip>}
              </div>
              <div className="mt-4"><WeekBar week={week} weeks={p.season?.weeks ?? 12} /></div>
              <div className="mt-3 flex items-center justify-between">
                <span className="t-label text-grey">{weekLabel(week, p.season)}</span>
                <AvatarStack people={p.members.map((m) => m.user)} openSpots={p.spots.filter((s) => !s.filledBy).length} />
              </div>
              {!wrapped && (
                <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                  <span className={`size-1.5 shrink-0 rounded-full ${next?.late ? "bg-red" : next ? "bg-cobalt" : "bg-mint"}`} />
                  <p className="t-small min-w-0 flex-1 truncate">
                    {next ? <><span className="text-grey">next for you · </span>{next.title}</> : <span className="text-grey">nothing on you this week. nice.</span>}
                  </p>
                  {next && <span className={`t-label shrink-0 ${next.late ? "text-red" : "text-grey"}`}>{next.late ? "late" : next.dueOn ? weekday(next.dueOn) : ""}</span>}
                  <span className="nudge text-grey" aria-hidden>→</span>
                </div>
              )}
            </Link>
          );
        })}
        <Link href={canPost(viewer.plan) ? "/post" : "/plans?for=post"} transitionTypes={T.forward} className="group press block rounded-card border border-dashed border-ink/15 p-4 hover:border-cobalt/50 hover:bg-cobalt-tint/40 lg:p-5">
          <p className="flex items-center gap-2 text-[15px] font-medium"><span className="grid size-7 place-items-center rounded-full bg-cobalt-tint text-cobalt transition-transform duration-300 group-hover:rotate-90"><IconPlus size={16} /></span> lead your own idea</p>
          <p className="t-small mt-1 text-grey">{canPost(viewer.plan) ? "post it, fundi drafts the season and finds your team." : "join another team, or move to founder to post your own idea."}</p>
        </Link>
      </div>

      {finished.length > 0 && (
        <>
          <Label className="mt-8">finished</Label>
          {finished.map((p) => (
            <Link key={p.id} href={`/projects/${p.slug}`} transitionTypes={T.forward} className="group flex items-center gap-3 border-b border-line py-3 transition-colors hover:text-cobalt">
              <Avatar src={p.owner.avatarUrl} name={p.owner.name} size={32} />
              <div className="flex-1"><p className="text-[14px]">{p.title}</p><p className="t-label text-grey">{p.season?.name} · {p.status === "archived" ? "archived · case on your profile" : "launched · demo day seal"}</p></div>
            </Link>
          ))}
        </>
      )}
    </div>
  );
}

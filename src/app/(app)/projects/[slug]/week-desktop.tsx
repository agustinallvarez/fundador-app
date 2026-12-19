import Link from "next/link";
import type { ReactNode } from "react";
import type { FundiEvent, Idea, Task } from "@/lib/types";
import { pad, weekLabel } from "@/lib/season";
import { Avatar, Label, WeekBar } from "@/components/ui/bits";
import { FundiMini } from "@/components/ui/fundi-mark";
import { TaskRow } from "@/components/app/task-row";

/** Figma 11.02 · project · this week on desktop: one column per owner, fundi + check-in underneath. */
export function WeekDesktop({ idea, week, tasks, fundi, menu, children }: { idea: Idea; week: number; tasks: Task[]; fundi?: FundiEvent; menu?: ReactNode; children?: ReactNode }) {
  const weeks = idea.season?.weeks ?? 12;
  const slug = idea.slug;
  const role = (m: Idea["members"][number]) => (m.role === "idea" ? "idea" : m.skill === "development" ? "dev" : m.skill);
  return (
    <div className="hidden px-10 pt-10 lg:block">
      {children}
      <div className="flex items-start justify-between gap-8">
        <div className="min-w-0 flex-1">
          <Label tone="cobalt">{idea.title} · {idea.season?.name} · {weekLabel(week, idea.season)}</Label>
          <h1 className="t-display mt-1">this week</h1>
          <div className="mt-3 max-w-[760px]"><WeekBar week={week} weeks={weeks} /></div>
        </div>
        <div className="flex flex-col items-end gap-3">
          <div className="flex">{idea.members.map((m, i) => <Avatar key={m.user.id} src={m.user.avatarUrl} name={m.user.name} size={40} ring className={i ? "-ml-2" : ""} />)}</div>
          <div className="flex items-center gap-1">
            <Link href={`/projects/${slug}/chat`} className="t-small inline-flex h-10 items-center rounded-pill border border-line px-6 font-medium hover:border-ink/30">team chat</Link>
            {menu}
          </div>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
        {idea.members.map((m) => {
          const mine = tasks.filter((t) => t.owner?.id === m.user.id);
          return (
            <section key={m.user.id} className="rounded-card border border-line bg-white p-[18px]">
              <div className="flex items-center gap-2">
                <Avatar src={m.user.avatarUrl} name={m.user.name} size={32} />
                <p className="text-[14px] font-medium">{m.user.name.split(" ")[0]} · {role(m)}</p>
              </div>
              <div className="mt-3">
                {mine.map((t) => <TaskRow key={t.id} task={t} href={`/projects/${slug}/tasks?task=${t.id}`} />)}
                {!mine.length && <p className="t-small py-3 text-grey">nothing this week.</p>}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6">
        {fundi ? (
          <div className="rounded-card bg-night p-5 text-white">
            <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi</p>
            <p className="t-body mt-2 text-white/90">{fundi.body}</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link href="/fundi" className="t-small inline-flex h-10 items-center justify-center rounded-pill bg-mint font-medium text-ink">see the change</Link>
              <Link href={`/projects/${slug}/tasks`} className="t-small inline-flex h-10 items-center justify-center rounded-pill bg-night2 font-medium text-white">see tasks</Link>
            </div>
          </div>
        ) : (
          <div className="rounded-card bg-night p-5 text-white">
            <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi</p>
            <p className="t-body mt-2 text-white/90">all quiet. i plan the week every monday, remind people before things are due and follow up when something slips. you approve every change.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link href="/fundi" className="t-small inline-flex h-10 items-center justify-center rounded-pill bg-mint font-medium text-ink">open fundi</Link>
              <Link href={`/projects/${slug}/tasks`} className="t-small inline-flex h-10 items-center justify-center rounded-pill bg-night2 font-medium text-white">see tasks</Link>
            </div>
          </div>
        )}
        <Link href={`/projects/${slug}/checkin`} className="block rounded-card bg-cobalt p-5 text-white">
          <p className="t-label text-white/70">friday check-in</p>
          <p className="t-h2 mt-2 text-[26px]">week {pad(week)}</p>
          <p className="t-small mt-2 text-white/80">every friday, 2 minutes: tick what you finished, say what&apos;s stuck and how the week felt. fundi reads every check-in and uses it to plan monday&apos;s tasks.</p>
          <span className="t-small mt-4 inline-flex h-10 items-center rounded-pill bg-white px-5 font-medium text-ink">open check-in</span>
        </Link>
      </div>
    </div>
  );
}

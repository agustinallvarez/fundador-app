import Link from "next/link";
import type { ReactNode } from "react";
import type { FundiEvent, Idea, Task } from "@/lib/types";
import { pad, weekLabel } from "@/lib/season";
import { Avatar, Label, ProgressAvatar, WeekBar } from "@/components/ui/bits";
import { FundiMini } from "@/components/ui/fundi-mark";
import { TaskRow } from "@/components/app/task-row";

/** Figma 11.02 · project · this week on desktop: one column per owner, fundi + check-in underneath. */
export function WeekDesktop({ idea, week, tasks, fundi, menu, children }: { idea: Idea; week: number; tasks: Task[]; fundi?: FundiEvent; menu?: ReactNode; children?: ReactNode }) {
  const weeks = idea.season?.weeks ?? 12;
  const slug = idea.slug;
  const role = (m: Idea["members"][number]) => (m.role === "idea" ? "idea" : m.skill === "development" ? "dev" : m.skill);
  return (
    <div className="hidden px-10 pt-7 lg:block">
      {children}
      <div className="flex items-start justify-between gap-8">
        <div className="min-w-0 flex-1">
          <Label tone="cobalt">{weekLabel(week, idea.season)}</Label>
          <h1 className="t-display mt-1">this week</h1>
          <div className="mt-3 max-w-[760px]"><WeekBar week={week} weeks={weeks} /></div>
        </div>
        <div className="flex flex-col items-end gap-3">
          <div className="group flex">{idea.members.map((m, i) => <Avatar key={m.user.id} src={m.user.avatarUrl} name={m.user.name} size={40} ring className={i ? "-ml-2 transition-[margin] duration-300 group-hover:-ml-0.5" : ""} />)}</div>
          <div className="flex items-center gap-1">
            {menu}
          </div>
        </div>
      </div>

      <div className="stagger mt-7 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
        {idea.members.map((m) => {
          const mine = tasks.filter((t) => t.owner?.id === m.user.id);
          const done = mine.filter((t) => t.status === "done").length;
          const late = mine.some((t) => t.late && t.status !== "done");
          return (
            <section key={m.user.id} className="rounded-card border border-line bg-white p-[18px] shadow-[0_1px_2px_rgba(11,11,13,.03)] transition-shadow duration-300 hover:shadow-[0_1px_2px_rgba(11,11,13,.04),0_12px_32px_-20px_rgba(11,11,13,.2)]">
              <div className="flex items-center gap-2.5">
                <ProgressAvatar src={m.user.avatarUrl} name={m.user.name} size={30} done={done} total={mine.length} late={late} />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium leading-tight">{m.user.name.split(" ")[0]}</p>
                  <p className="t-label text-grey">{role(m)}</p>
                </div>
                <span className={`t-label rounded-pill px-2 py-0.5 ${late ? "bg-red-tint text-red" : mine.length && done === mine.length ? "bg-mint-tint text-[#12935b]" : "bg-fog text-grey"}`}>{late ? "late" : `${done}/${mine.length}`}</span>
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
          <div className="fundi-edge rounded-card bg-night p-5 text-white">
            <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi</p>
            <p className="t-body mt-2 text-white/90">{fundi.body}</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link href="/fundi" className="press t-small inline-flex h-10 items-center justify-center rounded-pill bg-mint font-medium text-ink hover:bg-[#3fd894]">see the change</Link>
              <Link href={`/projects/${slug}/tasks`} className="press t-small inline-flex h-10 items-center justify-center rounded-pill bg-night2 font-medium text-white hover:bg-[#26262c]">see tasks</Link>
            </div>
          </div>
        ) : (
          <div className="fundi-edge rounded-card bg-night p-5 text-white">
            <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi</p>
            <p className="t-body mt-2 text-white/90">all quiet. i plan the week every monday, remind people before things are due and follow up when something slips. you approve every change.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link href="/fundi" className="press t-small inline-flex h-10 items-center justify-center rounded-pill bg-mint font-medium text-ink hover:bg-[#3fd894]">open fundi</Link>
              <Link href={`/projects/${slug}/tasks`} className="press t-small inline-flex h-10 items-center justify-center rounded-pill bg-night2 font-medium text-white hover:bg-[#26262c]">see tasks</Link>
            </div>
          </div>
        )}
        <Link href={`/projects/${slug}/checkin`} className="group card-i block rounded-card bg-cobalt p-5 text-white hover:shadow-[0_18px_40px_-18px_rgba(36,51,255,.6)]!">
          <p className="t-label text-white/70">friday check-in</p>
          <p className="t-h2 mt-2 text-[26px]">week {pad(week)}</p>
          <p className="t-small mt-2 text-white/80">every friday, 2 minutes: tick what you finished, say what&apos;s stuck and how the week felt. fundi reads every check-in and uses it to plan monday&apos;s tasks.</p>
          <span className="t-small mt-4 inline-flex h-10 items-center gap-1.5 rounded-pill bg-white px-5 font-medium text-ink">open check-in <span className="nudge">→</span></span>
        </Link>
      </div>
    </div>
  );
}

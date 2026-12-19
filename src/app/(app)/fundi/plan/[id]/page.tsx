import Link from "next/link";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/app/top-bar";
import { Avatar, Label } from "@/components/ui/bits";
import { firstName, weekPlan } from "@/lib/fundi/engine";
import type { TaskChange } from "@/lib/fundi/types";
import { pad } from "@/lib/season";
import { AnswerButton } from "../../approve-button";
import { loadEvent } from "../../data";

export const metadata = { title: "week plan" };

// Monday plan (Figma 05.02): the week per person, sized to each person's hours.
export default async function PlanPage({ params }: PageProps<"/fundi/plan/[id]">) {
  const { id } = await params;
  const data = await loadEvent(id);
  if (!data || data.event.kind !== "plan") notFound();
  const { event, project } = data;
  const week = Number(event.payload?.week ?? data.week);
  const drafted = ((event.payload?.changes as TaskChange[] | undefined) ?? []).filter((c) => c.op === "create");
  const rows = weekPlan(project, week).map((r) => {
    const extra = drafted.filter((c) => c.op === "create" && c.ownerId === r.person.id) as Extract<TaskChange, { op: "create" }>[];
    return { ...r, hours: r.hours + extra.reduce((s, c) => s + c.hours, 0), tasks: [...r.tasks, ...extra.map((c) => ({ title: c.title, hours: c.hours, due: c.due ?? null }))] };
  }).filter((r) => r.tasks.length);
  const total = rows.reduce((s, r) => s + r.hours, 0);
  const over = rows.filter((r) => r.hours > r.budget);
  const back = `/fundi?team=${project.idea.slug}`;

  return (
    <div className="dark-surface min-h-dvh">
      <TopBar dark back={back} title={`week ${pad(week)} plan`} />
      <div className="px-5 pb-8">
        <Label tone="mint">drafted by fundi · mon 8:00</Label>
        <h1 className="t-title mt-1">{Math.round(total)} hours across the team.</h1>
        <div className="mt-5 space-y-2">
          {rows.map((r) => (
            <div key={r.person.id} className="flex gap-3 rounded-card bg-night2 p-3.5">
              <Avatar src={r.person.avatarUrl} name={r.person.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="t-label text-white/45">{firstName(r.person)} · {r.role}</p>
                <p className="mt-0.5 text-[14px]">{r.tasks.map((t) => t.title).join(" · ")}</p>
              </div>
              <p className={`t-label ${r.hours > r.budget ? "text-red" : "text-mint"}`}>{r.hours}h</p>
            </div>
          ))}
          {!rows.length && <p className="t-small rounded-card bg-night2 p-4 text-white/60">no tasks for this week yet. fundi drafts them from the 12-week plan on monday.</p>}
        </div>
        <p className="t-small mt-4 text-white/55">
          {over.length ? `${over.map((r) => firstName(r.person)).join(" and ")} ${over.length > 1 ? "are" : "is"} over their hours. adjust before approving.` : "everyone stays inside their hours this week."}
        </p>
        <div className="mt-8 space-y-2">
          {event.needsAction ? <AnswerButton eventId={event.id} back={back}>approve plan</AnswerButton> : <p className="t-label text-center text-mint">approved</p>}
          <Link href={`/projects/${project.idea.slug}/tasks`} className="flex h-12 items-center justify-center rounded-pill bg-night2 text-[15px]">edit tasks</Link>
        </div>
      </div>
    </div>
  );
}

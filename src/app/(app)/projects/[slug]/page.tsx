import Link from "next/link";
import { db } from "@/lib/data";
import { pad } from "@/lib/season";
import { Avatar, Label, WeekBar } from "@/components/ui/bits";
import { FundiNote } from "@/components/ui/fundi-note";
import { TopBar } from "@/components/app/top-bar";
import { TaskRow } from "@/components/app/task-row";
import { loadProject } from "./data";
import { WeekDesktop } from "./week-desktop";

export default async function ProjectWeek({ params, searchParams }: PageProps<"/projects/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea, viewer, week, tasks } = await loadProject(slug);
  const thisWeek = tasks.filter((t) => t.week === week);
  const mine = thisWeek.filter((t) => t.owner?.id === viewer.id);
  const fundi = (await db.fundiFeed()).find((e) => e.ideaId === idea.id);

  return (
    <>
    <WeekDesktop idea={idea} week={week} tasks={thisWeek} fundi={fundi} />
    <div className="lg:hidden">
      <TopBar back="/projects" title={idea.title} right={<Link href={`/projects/${slug}/chat`} className="t-small px-3 text-cobalt">chat</Link>} />
      <div className="px-5 lg:px-10">
        {sp.checkin === "sent" && <p className="anim-rise t-small mb-4 rounded-card bg-mint-tint px-4 py-3 text-[#0d6b43]">check-in sent. fundi reads it and plans monday.</p>}
        <Label tone="cobalt">{idea.season?.name} · week {pad(week)} / 08</Label>
        <h1 className="t-title mt-1">this week</h1>
        <div className="mt-3"><WeekBar week={week} /></div>

        <div className="mt-5 grid grid-cols-4 gap-2 rounded-card bg-fog p-4">
          {idea.members.map((m) => {
            const t = thisWeek.filter((x) => x.owner?.id === m.user.id);
            const done = t.filter((x) => x.status === "done").length;
            const late = t.some((x) => x.late);
            return (
              <div key={m.user.id} className="flex flex-col items-center">
                <Avatar src={m.user.avatarUrl} name={m.user.name} size={40} />
                <span className={`t-label mt-1.5 ${late ? "text-red" : "text-grey"}`}>{done}/{t.length}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <Label>your tasks</Label>
          <Link href={`/projects/${slug}/tasks`} className="t-label text-cobalt">all tasks →</Link>
        </div>
        <div className="mt-1">
          {mine.map((t) => <TaskRow key={t.id} task={t} href={`/projects/${slug}/tasks?task=${t.id}`} />)}
          {!mine.length && <p className="t-small py-4 text-grey">nothing on you this week.</p>}
        </div>

        {fundi && <FundiNote className="mt-5">{fundi.body}</FundiNote>}

        <Link href={`/projects/${slug}/checkin`} className="mt-4 flex items-center justify-between rounded-card border border-line p-4">
          <div><p className="text-[14px] font-medium">friday check-in</p><p className="t-label text-grey">two minutes · week {pad(week)}</p></div>
          <span className="text-cobalt">→</span>
        </Link>
      </div>
    </div>
    </>
  );
}
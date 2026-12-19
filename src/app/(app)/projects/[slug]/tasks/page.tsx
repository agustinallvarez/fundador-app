import Link from "next/link";
import { clsx } from "clsx";
import { Avatar, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { TaskRow } from "@/components/app/task-row";
import { IconPlus } from "@/components/ui/icons";
import { TaskDetail } from "./task-detail";
import { loadProject } from "../data";

const TABS = ["mine", "team", "done"] as const;

export default async function Tasks({ params, searchParams }: PageProps<"/projects/[slug]/tasks">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea, viewer, week, tasks } = await loadProject(slug);
  const tab = (TABS as readonly string[]).includes(String(sp.tab)) ? String(sp.tab) : "team";
  const open = tasks.find((t) => t.id === sp.task);
  const list = tasks.filter((t) => t.week === week && (tab === "done" ? t.status === "done" : tab === "mine" ? t.owner?.id === viewer.id : true));
  const groups = idea.members.map((m) => ({ m, items: list.filter((t) => t.owner?.id === m.user.id) })).filter((g) => g.items.length);

  return (
    <div className="lg:max-w-[800px] lg:pt-6">
      <TopBar back={`/projects/${slug}`} title="tasks" right={<Link href={`/projects/${slug}/tasks/new`} aria-label="new task" className="grid size-11 place-items-center"><IconPlus /></Link>} />
      <div className="px-5 lg:px-10">
        <div className="grid grid-cols-3 rounded-pill bg-fog p-1">
          {TABS.map((t) => (
            <Link key={t} href={`?tab=${t}`} className={clsx("rounded-pill py-1.5 text-center text-[13px]", tab === t ? "bg-white font-medium shadow-sm" : "text-grey")}>{t}</Link>
          ))}
        </div>
        {groups.map(({ m, items }) => (
          <section key={m.user.id} className="mt-5">
            <Label className="flex items-center gap-2"><Avatar src={m.user.avatarUrl} name={m.user.name} size={16} />{m.user.name} · {m.role === "idea" ? "idea" : m.skill === "development" ? "dev" : m.skill}</Label>
            {items.map((t) => <TaskRow key={t.id} task={t} showOwner href={`?tab=${tab}&task=${t.id}`} />)}
          </section>
        ))}
        {!groups.length && <p className="t-small py-10 text-center text-grey">nothing here.</p>}
      </div>
      {open && <TaskDetail slug={slug} task={open} weeks={idea.season?.weeks ?? 12} members={idea.members.map((m) => m.user)} backHref={`?tab=${tab}`} />}
    </div>
  );
}

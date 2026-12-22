"use client";
import { useRouter, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleTask } from "@/app/actions";
import { addStep, deleteTask, moveTaskToNextWeek, toggleStep, updateTask } from "../../actions";
import type { Task } from "@/lib/types";
import { pad, weekday } from "@/lib/season";
import { Chip } from "@/components/ui/bits";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";

type P = { id: string; name: string };

// Figma 04.04 · task detail: owner, size, week, steps. marking done updates the week for everyone.
export function TaskDetail({ slug, task, weeks, members, backHref }: { slug: string; task: Task; weeks: number; members: P[]; backHref: string }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [step, setStep] = useState("");
  const close = () => router.replace(backHref, { scroll: false });
  const done = task.status === "done";
  const reassign = (ownerId: string) => start(async () => {
    const f = new FormData();
    f.set("slug", slug); f.set("taskId", task.id); f.set("ownerId", ownerId);
    await updateTask(f);
    router.refresh();
  });
  return (
    <Sheet onClose={close}>
      <Chip tone={task.late && !done ? "red" : "cobalt"}>{task.ownerSkill ?? "idea"}{task.dueOn ? ` · due ${weekday(task.dueOn)}` : ""}{task.late && !done ? " · late" : ""}</Chip>
      <h2 className="t-title mt-3">{task.title}</h2>
      <dl className="mt-5 divide-y divide-line border-y border-line text-[14px]">
        <div className="flex items-center justify-between py-2.5">
          <dt>owner</dt>
          <dd>
            <select aria-label="owner" disabled={pending} value={task.owner?.id ?? ""} onChange={(e) => reassign(e.target.value)} className="t-label bg-transparent text-right text-grey outline-none">
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </dd>
        </div>
        <div className="flex justify-between py-3"><dt>size</dt><dd className="t-label text-grey">{task.hours} hours</dd></div>
        <div className="flex justify-between py-3"><dt>week</dt><dd className="t-label text-grey">{pad(task.week)} / {pad(weeks)}</dd></div>
      </dl>
      <p className="t-label mt-5 text-grey">steps</p>
      {task.steps.map((s, i) => (
        <button key={s.title + i} disabled={pending} onClick={() => start(async () => { await toggleStep(slug, task.id, i); router.refresh(); })}
          className="flex w-full items-center gap-3 border-b border-line py-2.5 text-left text-[14px]">
          <span className={`grid size-5 place-items-center rounded-full border ${s.done ? "border-cobalt bg-cobalt text-white" : "border-ink/25"}`}>{s.done && <IconCheck size={10} />}</span>
          <span className={s.done ? "text-grey" : ""}>{s.title}</span>
        </button>
      ))}
      <form onSubmit={(e) => { e.preventDefault(); const t = step; setStep(""); start(async () => { await addStep(slug, task.id, t); router.refresh(); }); }} className="flex items-center gap-3 py-2.5">
        <span className="size-5 rounded-full border border-dashed border-ink/25" />
        <input value={step} onChange={(e) => setStep(e.target.value)} maxLength={80} placeholder="add a step" className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-grey" />
      </form>
      <Button className="mt-5" disabled={pending} variant={done ? "secondary" : "primary"} onClick={() => start(async () => { await toggleTask(task.id, !done, path); close(); })}>
        {done ? "mark as not done" : <><IconCheck size={14} /> mark as done</>}
      </Button>
      <div className="mt-3 flex justify-between">
        {!done && task.week < weeks + 4 ? (
          <button disabled={pending} onClick={() => start(async () => { await moveTaskToNextWeek(slug, task.id, task.week); close(); })} className="t-small text-cobalt">move to next week</button>
        ) : <span />}
        <button disabled={pending} onClick={() => { if (confirm("delete this task?")) start(async () => { await deleteTask(slug, task.id); close(); }); }} className="t-small text-grey hover:text-red">delete</button>
      </div>
    </Sheet>
  );
}

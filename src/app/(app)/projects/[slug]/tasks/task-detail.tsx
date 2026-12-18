"use client";
import { useRouter, usePathname } from "next/navigation";
import { useTransition } from "react";
import { toggleTask } from "@/app/actions";
import type { Task } from "@/lib/types";
import { pad, weekday } from "@/lib/season";
import { Chip } from "@/components/ui/bits";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";

export function TaskDetail({ task, week, backHref }: { task: Task; week: number; backHref: string }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const close = () => router.replace(backHref, { scroll: false });
  const done = task.status === "done";
  return (
    <Sheet onClose={close}>
      <Chip tone="cobalt">{task.ownerSkill ?? "idea"} · due {weekday(task.dueOn)}</Chip>
      <h2 className="t-title mt-3">{task.title}</h2>
      <dl className="mt-5 divide-y divide-line border-y border-line text-[14px]">
        {[["owner", task.owner?.name ?? "—"], ["size", `${task.hours} hours`], ["week", `${pad(task.week)} / 08`]].map(([k, v]) => (
          <div key={k} className="flex justify-between py-3"><dt>{k}</dt><dd className="t-label text-grey">{v}</dd></div>
        ))}
      </dl>
      {task.steps.length > 0 && (
        <>
          <p className="t-label mt-5 text-grey">steps</p>
          {task.steps.map((s) => (
            <div key={s.title} className="flex items-center gap-3 border-b border-line py-2.5 text-[14px] last:border-0">
              <span className={`grid size-5 place-items-center rounded-full border ${s.done ? "border-cobalt bg-cobalt text-white" : "border-ink/25"}`}>{s.done && <IconCheck size={10} />}</span>
              {s.title}
            </div>
          ))}
        </>
      )}
      <Button className="mt-6" disabled={pending} variant={done ? "secondary" : "primary"} onClick={() => start(async () => { await toggleTask(task.id, !done, path); close(); })}>
        {done ? "mark as not done" : <><IconCheck size={14} /> mark as done</>}
      </Button>
      <span className="hidden">{week}</span>
    </Sheet>
  );
}

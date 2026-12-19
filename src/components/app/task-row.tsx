"use client";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { toggleTask } from "@/app/actions";
import type { Task } from "@/lib/types";
import { weekday } from "@/lib/season";
import { Avatar } from "@/components/ui/bits";
import { IconCheck } from "@/components/ui/icons";

export function TaskRow({ task, href, showOwner }: { task: Task; href?: string; showOwner?: boolean }) {
  const path = usePathname();
  const [, start] = useTransition();
  const [done, setDone] = useOptimistic(task.status === "done");
  const late = task.late && !done;
  return (
    <div className="flex items-center gap-3 border-b border-line py-3 last:border-0">
      <button
        aria-label={done ? "mark as not done" : "mark as done"}
        onClick={() => start(async () => { setDone(!done); await toggleTask(task.id, !done, path); })}
        className={clsx("grid size-[22px] shrink-0 place-items-center rounded-full border transition-colors", done ? "border-cobalt bg-cobalt text-white" : late ? "border-red" : "border-ink/25 hover:border-cobalt")}
      >
        {done && <IconCheck size={12} />}
      </button>
      <Link href={href ?? "#"} className="min-w-0 flex-1">
        <p className={clsx("text-[14px]", done && "text-grey")}>{task.title}</p>
        <p className={clsx("t-label", late ? "text-red" : "text-grey")}>{late ? lateLabel(task.dueOn) : task.dueOn ? `due ${weekday(task.dueOn)} · ${task.hours}h` : `${task.hours}h`}</p>
      </Link>
      {showOwner && (
        <>
          <span className={clsx("t-label rounded-pill px-2 py-0.5", late ? "bg-red-tint text-red" : "bg-fog text-grey")}>{task.hours}h</span>
          {task.owner && <Avatar src={task.owner.avatarUrl} name={task.owner.name} size={24} />}
        </>
      )}
    </div>
  );
}

function lateLabel(due: string | null) {
  const d = due ? Math.max(1, Math.floor((Date.now() - new Date(due).getTime()) / 864e5)) : 1;
  return `${d} day${d === 1 ? "" : "s"} late`;
}

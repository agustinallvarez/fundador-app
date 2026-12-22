"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { toggleTask } from "@/app/actions";
import type { Task } from "@/lib/types";
import { weekday } from "@/lib/season";
import { Avatar } from "@/components/ui/bits";
import { IconCheck } from "@/components/ui/icons";
import { T } from "./route-transition";

export function TaskRow({ task, href, showOwner }: { task: Task; href?: string; showOwner?: boolean }) {
  const path = usePathname();
  const [, start] = useTransition();
  const [done, setDone] = useOptimistic(task.status === "done");
  const [justDone, setJustDone] = useState(false); // play the pop only when *you* tick it, not on load
  const late = task.late && !done;
  return (
    <div className="flex items-center gap-3 border-b border-line py-3 last:border-0">
      <button
        aria-label={done ? "mark as not done" : "mark as done"}
        aria-pressed={done}
        onClick={() => { setJustDone(!done); start(async () => { setDone(!done); await toggleTask(task.id, !done, path); }); }}
        className={clsx(
          "relative grid size-[22px] shrink-0 place-items-center rounded-full border transition-[background-color,border-color,transform] duration-200 active:scale-90",
          done ? "border-cobalt bg-cobalt text-white" : late ? "border-red hover:bg-red-tint" : "border-ink/25 hover:border-cobalt hover:bg-cobalt-tint",
          done && justDone && "check-on",
        )}
      >
        {done && <IconCheck size={12} />}
      </button>
      <Link href={href ?? "#"} transitionTypes={href ? T.forward : undefined} className="min-w-0 flex-1">
        <p className={clsx("relative inline-block max-w-full truncate text-[14px] transition-colors duration-300", done && "text-grey")}>
          {task.title}
          <span aria-hidden className={clsx("absolute left-0 top-1/2 h-px w-full origin-left bg-grey/70 transition-transform duration-300 [transition-timing-function:var(--ease-out)]", done ? "scale-x-100" : "scale-x-0")} />
        </p>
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

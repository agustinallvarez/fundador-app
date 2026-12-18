"use client";
import { useTransition } from "react";
import { leaveProject } from "../../actions";

export function LeaveButton({ slug }: { slug: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => leaveProject(slug))} className="mt-6 h-12 w-full rounded-pill border border-line text-[15px] font-medium text-red">
      {pending ? "leaving…" : "leave the team"}
    </button>
  );
}

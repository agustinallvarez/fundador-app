"use client";
import { useTransition } from "react";
import { resumeProject } from "../actions";

export function ResumeButton({ slug }: { slug: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => resumeProject(slug))} className="t-label shrink-0 rounded-pill bg-white px-3 py-1.5 text-cobalt">
      {pending ? "…" : "resume now"}
    </button>
  );
}

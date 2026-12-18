"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { changeRole } from "../../actions";

export function RoleButton({ slug, userId, skill }: { slug: string; userId: string; skill: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button disabled={pending} onClick={() => start(async () => { await changeRole(slug, userId, skill); router.replace(`/projects/${slug}/team`); })}
      className="t-label rounded-pill bg-fog px-3 py-1.5 hover:bg-cobalt-tint hover:text-cobalt">{skill}</button>
  );
}

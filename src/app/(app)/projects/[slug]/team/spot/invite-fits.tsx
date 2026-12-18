"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { inviteFits } from "../../../actions";

export function InviteFits({ slug, ids }: { slug: string; ids: string[] }) {
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="grid grid-cols-2 gap-2">
      <button disabled={pending || sent} onClick={() => start(async () => { await inviteFits(slug, ids); setSent(true); })}
        className="h-10 rounded-pill bg-mint text-[13px] font-medium text-ink disabled:opacity-60">{sent ? "invited ✓" : `invite all ${ids.length}`}</button>
      <Link href={`/projects/${slug}/team/requests`} className="grid h-10 place-items-center rounded-pill bg-night2 text-[13px] text-white">see more</Link>
    </div>
  );
}

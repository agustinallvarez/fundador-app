import Link from "next/link";
import { clsx } from "clsx";
import type { Idea } from "@/lib/types";
import { Avatar, Chip, SpotDots } from "./bits";

export function IdeaCard({ idea, highlight, blurred, cta = "view" }: { idea: Idea; highlight?: boolean; blurred?: boolean; cta?: "join" | "view" }) {
  const open = idea.spots.some((s) => !s.filledBy);
  return (
    <Link
      href={`/discover/${idea.slug}`}
      aria-hidden={blurred}
      tabIndex={blurred ? -1 : undefined}
      className={clsx(
        "block rounded-card border bg-white p-4 transition-colors",
        highlight ? "border-cobalt" : "border-line hover:border-ink/25",
        blurred && "pointer-events-none select-none blur-[5px]",
      )}
    >
      <div className="flex items-start gap-2.5">
        <Avatar src={idea.owner.avatarUrl} name={idea.owner.name} size={28} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium leading-tight">{idea.title}</p>
          <p className="t-label text-grey">by {idea.owner.name} · {idea.city ?? "remote"}</p>
        </div>
        {open && <Chip tone="mint">open spot</Chip>}
      </div>
      <p className="t-small mt-3 text-ink/80">{idea.pitch}</p>
      <div className="mt-4 flex items-center justify-between">
        <SpotDots spots={idea.spots} />
        <span className={clsx("t-small inline-flex h-8 items-center rounded-pill px-4 font-medium", cta === "join" ? "bg-cobalt text-white" : "border border-line")}>{cta}</span>
      </div>
    </Link>
  );
}

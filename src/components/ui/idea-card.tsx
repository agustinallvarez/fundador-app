import Link from "next/link";
import { clsx } from "clsx";
import type { Idea } from "@/lib/types";
import { Avatar, Chip, SpotDots } from "./bits";

/**
 * desktopHref: on desktop (lg) the card opens the idea in the side panel instead of a new page
 * (Figma 11.01, list + detail side by side). Mobile keeps /discover/[slug].
 */
export function IdeaCard({ idea, highlight, blurred, cta = "view", desktopHref }: { idea: Idea; highlight?: boolean; blurred?: boolean; cta?: "join" | "view"; desktopHref?: string }) {
  const open = idea.spots.some((s) => !s.filledBy);
  return (
    <div
      aria-hidden={blurred}
      className={clsx(
        "relative rounded-card border bg-white p-4 transition-colors lg:p-5",
        highlight ? "border-cobalt ring-1 ring-cobalt/30" : "border-line hover:border-ink/25",
        blurred && "pointer-events-none select-none blur-[5px]",
      )}
    >
      <Link href={`/discover/${idea.slug}`} tabIndex={blurred ? -1 : undefined} className={clsx("absolute inset-0 rounded-card", desktopHref && "lg:hidden")} aria-label={idea.title} />
      {desktopHref && <Link href={desktopHref} scroll={false} tabIndex={blurred ? -1 : undefined} className="absolute inset-0 hidden rounded-card lg:block" aria-label={idea.title} />}
      <div className="flex items-start gap-2.5">
        <Avatar src={idea.owner.avatarUrl} name={idea.owner.name} size={28} className="lg:size-9!" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium leading-tight lg:text-[17px]">{idea.title}</p>
          <p className="t-label text-grey">by {idea.owner.name} · {idea.city ?? "remote"}</p>
        </div>
        {open && <Chip tone="mint">open spot</Chip>}
      </div>
      <p className="t-small mt-3 text-ink/80">{idea.pitch}</p>
      <div className="mt-4 flex items-center justify-between">
        <SpotDots spots={idea.spots} />
        <span className={clsx("t-small inline-flex h-8 items-center rounded-pill px-4 font-medium", cta === "join" ? "bg-cobalt text-white" : "border border-line")}>{cta}</span>
      </div>
    </div>
  );
}

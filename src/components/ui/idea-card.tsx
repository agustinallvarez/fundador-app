import Link from "next/link";
import { clsx } from "clsx";
import type { Idea } from "@/lib/types";
import { Avatar, AvatarStack, Chip } from "./bits";
import { T } from "@/components/app/route-transition";

/**
 * desktopHref: on desktop (lg) the card opens the idea in the side panel instead of a new page
 * (Figma 11.01, list + detail side by side). Mobile keeps /discover/[slug].
 */
export function IdeaCard({ idea, highlight, blurred, cta = "view", desktopHref }: { idea: Idea; highlight?: boolean; blurred?: boolean; cta?: "join" | "view"; desktopHref?: string }) {
  const openSpots = idea.spots.filter((s) => !s.filledBy);
  const open = openSpots.length > 0;
  const share = Math.round(100 / Math.max(1, idea.members.length + openSpots.length));
  return (
    <div
      aria-hidden={blurred}
      className={clsx(
        "group card-i relative min-w-0 rounded-card border bg-white p-4 lg:p-5",
        highlight ? "border-cobalt shadow-[0_0_0_3px_rgba(36,51,255,.08),0_14px_34px_-20px_rgba(36,51,255,.45)]" : "border-line",
        blurred && "pointer-events-none select-none blur-[5px]",
      )}
    >
      <Link href={`/discover/${idea.slug}`} transitionTypes={T.forward} tabIndex={blurred ? -1 : undefined} className={clsx("absolute inset-0 z-10 rounded-card", desktopHref && "lg:hidden")} aria-label={idea.title} />
      {desktopHref && <Link href={desktopHref} scroll={false} tabIndex={blurred ? -1 : undefined} className="absolute inset-0 z-10 hidden rounded-card lg:block" aria-label={idea.title} />}

      <div className="flex items-center gap-2">
        <Avatar src={idea.owner.avatarUrl} name={idea.owner.name} size={22} />
        <p className="t-label min-w-0 flex-1 truncate text-grey">{idea.owner.name ? <>{idea.owner.name}&apos;s idea</> : "an idea"} · {idea.city ?? "remote"}</p>
        {open ? <Chip tone="mint" live>{openSpots.length === 1 ? `${openSpots[0].skill} wanted` : `${openSpots.length} spots open`}</Chip> : <Chip>team full</Chip>}
      </div>

      <p className="mt-3 text-[19px] font-medium leading-[1.1] tracking-[-0.03em] transition-colors group-hover:text-cobalt lg:text-[21px]">{idea.title}</p>
      <p className="t-small mt-1.5 line-clamp-2 text-ink/70">{idea.pitch}</p>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <AvatarStack people={idea.members.map((m) => m.user)} size={22} openSpots={openSpots.length} />
          <span className="t-label min-w-0 truncate text-grey">
            {open ? `${openSpots.map((s) => s.skill).join(" + ")} · ${share}%` : `${idea.members.length} owners · equal parts`}
          </span>
        </div>
        <span
          className={clsx(
            "t-small inline-flex h-8 shrink-0 items-center gap-1 rounded-pill px-3.5 font-medium transition-colors duration-200",
            cta === "join" ? "bg-cobalt text-white" : "border border-line group-hover:border-ink/25",
          )}
        >
          {cta}
          <span className="nudge" aria-hidden>→</span>
        </span>
      </div>
    </div>
  );
}

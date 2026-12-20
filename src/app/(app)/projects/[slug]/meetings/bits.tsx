import Link from "next/link";
import { clsx } from "clsx";
import type { Meeting } from "@/lib/meetings/types";
import { PROVIDER_LABEL } from "@/lib/meetings/types";
import { AvatarStack, Chip } from "@/components/ui/bits";
import { LocalTime } from "@/components/app/local-time";
import { T } from "@/components/app/route-transition";

export const providerShort = (p: Meeting["provider"]) => (p === "jitsi" ? "free video link" : p === "link" ? "own link" : PROVIDER_LABEL[p]);

/** joinable from 15 minutes before until the end */
export const isLive = (m: Meeting) => {
  if (m.status !== "confirmed" || !m.startsAt) return false;
  const t = new Date(m.startsAt).getTime();
  return Date.now() > t - 15 * 60_000 && Date.now() < t + m.durationMin * 60_000;
};
export const isPast = (m: Meeting) => !!m.startsAt && new Date(m.startsAt).getTime() + m.durationMin * 60_000 < Date.now();

export function MeetingRow({ m, slug, viewerId, members }: { m: Meeting; slug: string; viewerId: string; members: number }) {
  const mustAnswer = m.status === "polling" && !m.answered.includes(viewerId);
  const live = isLive(m);
  return (
    <Link href={`/projects/${slug}/meetings/${m.id}`} transitionTypes={T.forward}
      className={clsx("group card-i flex items-center gap-4 rounded-card border p-4", mustAnswer ? "border-cobalt/40 bg-cobalt-tint/40" : "border-line")}>
      <DateTile iso={m.startsAt ?? m.options[0]?.startsAt} polling={m.status === "polling"} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium">{m.title}</p>
        <p className="t-label mt-0.5 truncate text-grey">
          {m.status === "confirmed" && m.startsAt ? <><LocalTime iso={m.startsAt} style="relative" /> · {m.durationMin} min · {providerShort(m.provider)}</>
            : mustAnswer ? `pick your times · ${m.options.length} options` : m.status === "polling" ? `${m.options.length} times proposed · ${m.answered.length}/${members} answered`
            : "canceled"}
        </p>
      </div>
      {live ? <Chip tone="mint" live>now</Chip>
        : mustAnswer ? <Chip tone="cobalt" className="hidden sm:inline-flex">your turn</Chip>
        : m.status === "polling" ? <span className="hidden sm:block"><AvatarStack people={m.options.flatMap((o) => o.yes).filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i).slice(0, 4)} size={22} /></span>
        : null}
      <span className="nudge text-cobalt">→</span>
    </Link>
  );
}

/** calendar-leaf tile: month + day; dashed while the time is still being picked */
export function DateTile({ iso, polling }: { iso?: string | null; polling?: boolean }) {
  return (
    <span className={clsx("grid size-12 shrink-0 place-items-center rounded-[12px] text-center leading-none", polling ? "border border-dashed border-cobalt text-cobalt" : "bg-ink text-white")}>
      {iso ? (
        <span>
          <LocalTime iso={iso} style="dayshort" className="t-label block whitespace-nowrap text-[10px]! opacity-70" />
          {polling ? <span className="mt-0.5 block text-[15px] font-medium">?</span> : <LocalTime iso={iso} style="time" className="mt-0.5 block text-[13px] font-medium tabular-nums" />}
        </span>
      ) : <span className="text-[15px]">?</span>}
    </span>
  );
}

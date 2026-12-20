"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { answerMeeting, confirmMeeting } from "../../../meeting-actions";
import { AvatarStack, Chip } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";
import { fmt, useTimeZone } from "@/components/app/local-time";
import type { MeetingOption } from "@/lib/meetings/types";

type Opt = MeetingOption & { everyone: boolean };

/** Tick every time that works. The organizer can set any time right from here. */
export function Poll({ slug, meetingId, options, mine, answered, manage, members }: {
  slug: string; meetingId: string; options: Opt[]; mine: string[]; answered: boolean; manage: boolean; members: number;
}) {
  const tz = useTimeZone();
  const router = useRouter();
  const [pick, setPick] = useState<string[]>(mine);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [setting, setSetting] = useState<string | null>(null);
  const best = useMemo(() => options.reduce((m, o) => Math.max(m, o.yes.length), 0), [options]);
  const changed = !answered || pick.length !== mine.length || pick.some((p) => !mine.includes(p));

  // group by day in the viewer's zone
  const days = useMemo(() => {
    const g: { day: string; opts: Opt[] }[] = [];
    for (const o of options) {
      const day = fmt(o.startsAt, "day", tz);
      const last = g[g.length - 1];
      if (last?.day === day) last.opts.push(o);
      else g.push({ day, opts: [o] });
    }
    return g;
  }, [options, tz]);

  const done = (res: { confirmed?: boolean; ok?: boolean; warning?: string | null }, fallback: string) => {
    const q = res.confirmed || res.ok ? `set=1${res.warning ? `&warn=${encodeURIComponent(res.warning)}` : ""}` : fallback;
    router.replace(`/projects/${slug}/meetings/${meetingId}?${q}`, { scroll: false });
    router.refresh();
  };

  return (
    <>
      {!options.length && <p className="t-small mt-4 rounded-card bg-fog px-4 py-3 text-grey">all the proposed times have passed. propose new ones from meetings.</p>}
      <div className="mt-2 space-y-5">
        {days.map(({ day, opts }) => (
          <div key={day}>
            <p className="t-label text-grey">{day}</p>
            <div className="mt-1.5 space-y-2">
              {opts.map((o) => {
                const on = pick.includes(o.id);
                const top = o.yes.length === best && best > 0;
                return (
                  <div key={o.id} className={clsx("flex items-center gap-3 rounded-[12px] border px-4 py-3 transition-colors", on ? "border-cobalt bg-cobalt-tint/60" : "border-line")}>
                    <button type="button" aria-pressed={on} onClick={() => setPick(on ? pick.filter((x) => x !== o.id) : [...pick, o.id])} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className={clsx("grid size-6 shrink-0 place-items-center rounded-full border transition-colors", on ? "check-on relative border-cobalt bg-cobalt text-white" : "border-ink/25")}>{on && <IconCheck size={11} />}</span>
                      <span className={clsx("text-[17px] font-medium tabular-nums", on && "text-cobalt")}>{fmt(o.startsAt, "time", tz)}</span>
                      <span className="t-label truncate text-grey">{o.yes.length}/{members} can</span>
                    </button>
                    {o.everyone ? <Chip tone="mint">everyone</Chip> : top && options.length > 1 ? <Chip tone="cobalt">best so far</Chip> : null}
                    <AvatarStack people={o.yes} size={22} />
                    {manage && (
                      <button type="button" disabled={!!setting} onClick={() => { setSetting(o.id); start(async () => { const r = await confirmMeeting(slug, meetingId, o.id); if (!r.ok) setError("couldn't set it. try again."); setSetting(null); done(r, "x=1"); }); }}
                        className="t-label shrink-0 rounded-pill bg-ink px-2.5 py-1 text-white hover:bg-black disabled:opacity-40">{setting === o.id ? "…" : "set"}</button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {error && <p className="t-small mt-4 text-center text-red">{error}</p>}
      {options.length > 0 && (
        <>
          <Button className="mt-6" disabled={pending || !changed} onClick={() => start(async () => { setError(null); done(await answerMeeting(slug, meetingId, pick), "answered=1"); })}>
            {pending && !setting ? "sending…" : !changed ? "your times are in" : pick.length ? `send my ${pick.length} time${pick.length > 1 ? "s" : ""}` : "none of these work for me"}
          </Button>
          <p className="t-label mt-3 text-center text-grey">when everyone has answered, the earliest time that works for all is set on its own{manage ? ". or tap set on any time." : "."}</p>
        </>
      )}
    </>
  );
}

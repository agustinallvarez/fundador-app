import Link from "next/link";
import { clsx } from "clsx";
import { db } from "@/lib/data";
import { ago } from "@/lib/season";
import { groupOf, type InboxGroup } from "@/lib/notify/rules";
import type { Notification } from "@/lib/types";
import { Avatar, Label } from "@/components/ui/bits";
import { FundiMini } from "@/components/ui/fundi-mark";
import { ButtonLink } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";
import { markInboxRead } from "@/app/actions";
import { Crossfade, T } from "@/components/app/route-transition";

export const metadata = { title: "inbox" };

// Figma 08.01 · people first, fundi second, season news last.
// Nothing is urgent unless a person is waiting on you: only that gets the red dot.
const GROUPS: { id: InboxGroup; label: string }[] = [
  { id: "needs_you", label: "needs you" },
  { id: "fundi", label: "fundi" },
  { id: "season", label: "season" },
];

function Lead({ n }: { n: Notification }) {
  if (n.actor) return <Avatar src={n.actor.avatarUrl} name={n.actor.name} size={36} />;
  const box = "grid size-9 shrink-0 place-items-center";
  if (n.kind === "fundi") return <span className={box}><FundiMini size={18} color="#12935b" /></span>;
  if (n.kind === "seal" || n.kind === "badge") return <span className={clsx(box, "text-cobalt")}><IconCheck size={16} /></span>;
  if (n.kind === "demo_day" || n.kind === "wave_open")
    return (
      <span className={clsx(box, "text-cobalt")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
      </span>
    );
  return <span className={box}><span className={clsx("size-2 rounded-full", n.kind === "task_late" ? "bg-red" : "bg-ink")} /></span>;
}

// Mobile: grouped list, each row opens its target. Desktop (Figma 19.02): list left, the selected item right.
export default async function Inbox({ searchParams }: PageProps<"/inbox">) {
  const sp = await searchParams;
  const [items, viewer] = await Promise.all([db.notifications(), db.viewer()]);
  const waiting = items.filter((n) => !n.read && groupOf(n) === "needs_you").length;
  const unread = items.filter((n) => !n.read).length;
  const selected = items.find((n) => n.id === sp.n) ?? items[0] ?? null;
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[400px_minmax(0,1fr)]">
      <div className="px-5 pt-6 lg:border-r lg:border-line lg:px-6 lg:pt-10">
        <div className="flex items-end justify-between">
          <div>
            <Label tone="cobalt">{waiting ? `${waiting} need you` : unread ? `${unread} new` : "all caught up"}</Label>
            <h1 className="t-title mt-1 lg:t-display">inbox</h1>
          </div>
          <div className="flex items-center gap-3">
            {unread > 0 && <form action={markInboxRead}><button className="t-label text-cobalt">mark all read</button></form>}
            <Link href="/inbox/settings" aria-label="notification settings" className="grid size-9 place-items-center rounded-full text-grey hover:text-ink">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></svg>
            </Link>
            <Link href="/profile" aria-label="profile" className="lg:hidden"><Avatar src={viewer!.avatarUrl} name={viewer!.name} size={36} /></Link>
          </div>
        </div>

        {GROUPS.map((g) => {
          const rows = items.filter((n) => groupOf(n) === g.id);
          if (!rows.length) return null;
          return (
            <section key={g.id} className="mt-6">
              <Label>{g.label}</Label>
              <ul className="stagger mt-1 lg:space-y-1">
                {rows.map((n) => {
                  const on = n.id === selected?.id;
                  return (
                    <li key={n.id} className="group relative">
                      <Link href={n.href ? `/inbox/open/${n.id}` : "#"} transitionTypes={T.forward} className="absolute inset-0 z-10 lg:hidden" aria-label={n.title} />
                      <Link href={`/inbox?n=${n.id}`} scroll={false} className="absolute inset-0 z-10 hidden rounded-[12px] lg:block" aria-label={n.title} />
                      <div className={clsx("pointer-events-none flex items-center gap-3 border-b border-line py-3.5 transition-colors duration-200 group-active:bg-ink/[.03] lg:rounded-[12px] lg:border-0 lg:px-3", on ? "lg:bg-cobalt-tint" : "lg:group-hover:bg-white")}>
                        <Lead n={n} />
                        <div className="min-w-0 flex-1">
                          <p className={clsx("truncate text-[14px]", !n.read && "font-medium")}>{n.title}</p>
                          {n.body && <p className="t-small truncate text-grey">{n.body}</p>}
                        </div>
                        {!n.read && g.id === "needs_you" ? (
                          <span className="t-label flex shrink-0 items-center gap-1.5 text-cobalt"><span className="live-dot size-1.5! text-red" />new</span>
                        ) : (
                          <span className="t-label shrink-0 text-grey">{ago(n.createdAt)}</span>
                        )}
                        <span className="nudge text-grey transition-transform group-hover:translate-x-0.5 lg:hidden" aria-hidden>›</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!items.length && <p className="t-small py-16 text-center text-grey">nothing yet. joins, mentions and fundi land here.</p>}
      </div>

      <section className="hidden px-10 pt-[88px] lg:block">
        {selected ? (
          <Crossfade k={selected.id}>
          <div className="max-w-[640px]">
            <Label tone={selected.kind === "task_late" ? "red" : "cobalt"}>{selected.kind.replace("_", " ")} · {ago(selected.createdAt)}</Label>
            <h2 className="t-display mt-2">{selected.title}</h2>
            {selected.body && <p className="t-body mt-3 text-grey">{selected.body}</p>}
            {selected.href && <ButtonLink href={`/inbox/open/${selected.id}`} className="group mt-8 lg:w-auto lg:px-10">open <span className="nudge" aria-hidden>→</span></ButtonLink>}
          </div>
          </Crossfade>
        ) : (
          <p className="t-small text-grey">pick something on the left.</p>
        )}
      </section>
    </div>
  );
}

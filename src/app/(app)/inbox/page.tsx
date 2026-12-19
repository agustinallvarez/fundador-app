import Link from "next/link";
import { clsx } from "clsx";
import { db } from "@/lib/data";
import { ago } from "@/lib/season";
import { Label } from "@/components/ui/bits";
import { FundiMini } from "@/components/ui/fundi-mark";
import { ButtonLink } from "@/components/ui/button";
import { markInboxRead } from "@/app/actions";

export const metadata = { title: "inbox" };

const DOT: Record<string, string> = { task_late: "bg-red", fundi: "bg-mint", seal: "bg-cobalt", wave_open: "bg-cobalt" };

// Mobile: one list, each row opens its target. Desktop (Figma 19.02): list left, the selected item right.
export default async function Inbox({ searchParams }: PageProps<"/inbox">) {
  const sp = await searchParams;
  const items = await db.notifications();
  const unread = items.filter((n) => !n.read).length;
  const selected = items.find((n) => n.id === sp.n) ?? items[0] ?? null;
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="px-5 pt-6 lg:border-r lg:border-line lg:px-6 lg:pt-10">
        <div className="flex items-end justify-between">
          <div>
            <Label tone="cobalt">{unread ? `${unread} new` : "all caught up"}</Label>
            <h1 className="t-title mt-1 lg:t-display">inbox</h1>
          </div>
          {unread > 0 && <form action={markInboxRead}><button className="t-label text-cobalt">mark all read</button></form>}
        </div>
        <ul className="mt-4 lg:mt-6 lg:space-y-1">
          {items.map((n) => {
            const on = n.id === selected?.id;
            return (
              <li key={n.id} className="relative">
                <Link href={n.href ?? "#"} className="absolute inset-0 lg:hidden" aria-label={n.title} />
                <Link href={`/inbox?n=${n.id}`} scroll={false} className="absolute inset-0 hidden lg:block" aria-label={n.title} />
                <div className={clsx("pointer-events-none flex gap-3 border-b border-line py-4 lg:rounded-[12px] lg:border-0 lg:px-3 lg:py-3", on && "lg:bg-cobalt-tint")}>
                  <span className="mt-1.5 grid size-4 shrink-0 place-items-center">
                    {n.kind === "fundi" ? <FundiMini size={14} color="#12935b" /> : <span className={clsx("size-2 rounded-full", n.read ? "bg-line" : DOT[n.kind] ?? "bg-ink")} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={clsx("text-[14px]", !n.read && "font-medium")}>{n.title}</p>
                    {n.body && <p className="t-small text-grey lg:truncate">{n.body}</p>}
                  </div>
                  <span className="t-label shrink-0 text-grey">{ago(n.createdAt)}</span>
                </div>
              </li>
            );
          })}
        </ul>
        {!items.length && <p className="t-small py-16 text-center text-grey">nothing yet. joins, late tasks and fundi land here.</p>}
      </div>

      <section className="hidden px-10 pt-[88px] lg:block">
        {selected ? (
          <div className="max-w-[640px]">
            <Label tone={selected.kind === "task_late" ? "red" : "cobalt"}>{selected.kind.replace("_", " ")} · {ago(selected.createdAt)}</Label>
            <h2 className="t-display mt-2">{selected.title}</h2>
            {selected.body && <p className="t-body mt-3 text-grey">{selected.body}</p>}
            {selected.href && <ButtonLink href={selected.href} className="mt-8 lg:w-auto lg:px-10">open</ButtonLink>}
          </div>
        ) : (
          <p className="t-small text-grey">pick something on the left.</p>
        )}
      </section>
    </div>
  );
}

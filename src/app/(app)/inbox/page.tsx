import Link from "next/link";
import { clsx } from "clsx";
import { db } from "@/lib/data";
import { ago } from "@/lib/season";
import { Label } from "@/components/ui/bits";
import { FundiMini } from "@/components/ui/fundi-mark";
import { markInboxRead } from "@/app/actions";

export const metadata = { title: "inbox" };

const DOT: Record<string, string> = { task_late: "bg-red", fundi: "bg-mint", seal: "bg-cobalt", wave_open: "bg-cobalt" };

export default async function Inbox() {
  const items = await db.notifications();
  const unread = items.filter((n) => !n.read).length;
  return (
    <div className="px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex items-end justify-between">
        <div>
          <Label tone="cobalt">{unread ? `${unread} new` : "all caught up"}</Label>
          <h1 className="t-title mt-1">inbox</h1>
        </div>
        {unread > 0 && <form action={markInboxRead}><button className="t-label text-cobalt">mark all read</button></form>}
      </div>
      <ul className="mt-4">
        {items.map((n) => (
          <li key={n.id}>
            <Link href={n.href ?? "#"} className="flex gap-3 border-b border-line py-4">
              <span className="mt-1.5 grid size-4 shrink-0 place-items-center">
                {n.kind === "fundi" ? <FundiMini size={14} color="#12935b" /> : <span className={clsx("size-2 rounded-full", n.read ? "bg-line" : DOT[n.kind] ?? "bg-ink")} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={clsx("text-[14px]", !n.read && "font-medium")}>{n.title}</p>
                {n.body && <p className="t-small text-grey">{n.body}</p>}
              </div>
              <span className="t-label shrink-0 text-grey">{ago(n.createdAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!items.length && <p className="t-small py-16 text-center text-grey">nothing yet. joins, late tasks and fundi land here.</p>}
    </div>
  );
}

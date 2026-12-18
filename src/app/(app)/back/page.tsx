import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Avatar, Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";
import { pad } from "@/lib/season";

export const metadata = { title: "welcome back" };

// Figma 12.06 · what happened while you were away, in one fundi note, then straight to your project.
export default async function WelcomeBack({ searchParams }: PageProps<"/back">) {
  const sp = await searchParams;
  const d = Math.min(365, Math.max(0, Math.floor(Number(sp.d)) || 0));
  const [viewer, away] = await Promise.all([db.viewer(), db.awaySummary(d || undefined)]);
  if (!away) redirect("/projects");
  const days = away.daysAway;
  const first = viewer!.name.split(" ")[0];
  const p = away.project;
  return (
    <div className="flex min-h-[calc(100dvh-84px)] flex-col px-5 pb-6 pt-6 lg:px-10 lg:pt-10">
      <div className="flex items-start justify-between">
        <div>
          <Label tone="cobalt">welcome back · {days} day{days === 1 ? "" : "s"} away</Label>
          <h1 className="t-title mt-1">hi {first}.</h1>
        </div>
        <Link href="/profile" aria-label="profile"><Avatar src={viewer!.avatarUrl} name={viewer!.name} size={36} /></Link>
      </div>

      <FundiNote label="while you were away" className="mt-5">
        <p>{away.lines}</p>
        {away.bullets.length > 0 && (
          <ul className="mt-3 space-y-1">
            {away.bullets.map((b) => (
              <li key={b} className="t-label flex items-center gap-2 text-white/80"><span className="size-1.5 rounded-full bg-mint" />{b}</li>
            ))}
          </ul>
        )}
      </FundiNote>

      {p && (
        <Link href={`/projects/${p.slug}`} className="mt-auto block rounded-card border border-line p-4">
          <Label>{p.title} · week {pad(p.week)}</Label>
          <p className="mt-1 text-[15px] font-medium">{p.nextTask ?? "you're all caught up"}</p>
          <div className="mt-3 flex gap-1" aria-label={`${Math.round(p.progress * 100)}% of this week done`}>
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i < Math.round(p.progress * 12) ? "bg-cobalt" : "bg-line"}`} />
            ))}
          </div>
        </Link>
      )}
      <ButtonLink href={p ? `/projects/${p.slug}` : "/discover"} className="mt-6">{p ? `open ${p.title}` : "find a team"}</ButtonLink>
    </div>
  );
}

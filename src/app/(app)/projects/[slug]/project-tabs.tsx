"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

const HIDE = ["/next", "/demo-day/live", "/demo-day/seal"];

/** Desktop project header: title, where the season is, and tabs for every part of the project. */
export function ProjectTabs({ slug, title, sub, leader, requests }: { slug: string; title: string; sub: string; leader: boolean; requests: boolean }) {
  const path = usePathname();
  const base = `/projects/${slug}`;
  if (HIDE.some((h) => path.startsWith(base + h))) return null;
  const tabs = [
    { href: base, label: "this week", exact: true },
    { href: `${base}/tasks`, label: "tasks" },
    { href: `${base}/chat`, label: "chat" },
    { href: `${base}/team`, label: "team" },
    { href: `${base}/season`, label: "season + demo day", also: [`${base}/demo-day`] },
    { href: `/fundi/roadmap/${slug}`, label: "12-week plan" },
  ];
  const on = (t: (typeof tabs)[number]) => (t.exact ? path === t.href : path.startsWith(t.href) || !!t.also?.some((a) => path.startsWith(a)));
  return (
    <div className="hidden border-b border-line bg-white px-10 pt-7 lg:block">
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="t-label text-grey">projects · {sub}</p>
          <Link href={base} className="t-h2 mt-1 block truncate hover:text-cobalt">{title}</Link>
        </div>
        <div className="flex shrink-0 items-center gap-2 pb-1">
          {leader && requests && <Link href={`${base}/team/requests`} className="t-small inline-flex h-9 items-center rounded-pill border border-line px-4 font-medium hover:border-ink/30">who wants to join</Link>}
          {leader && <Link href={`${base}/edit`} className="t-small inline-flex h-9 items-center rounded-pill border border-line px-4 font-medium hover:border-ink/30">edit idea</Link>}
          <Link href={`${base}/checkin`} className="t-small inline-flex h-9 items-center rounded-pill bg-cobalt px-4 font-medium text-white">friday check-in</Link>
        </div>
      </div>
      <nav className="mt-5 flex gap-6" aria-label="project">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} aria-current={on(t) ? "page" : undefined} className={clsx("-mb-px border-b-2 pb-3 text-[14px] transition-colors", on(t) ? "border-cobalt text-ink" : "border-transparent text-grey hover:text-ink")}>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

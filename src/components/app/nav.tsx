"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import type { ReactNode } from "react";
import { IconDiscover, IconFundi, IconInbox, IconPlus, IconProjects } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/bits";
import { T } from "./route-transition";

const TABS = [
  { href: "/discover", label: "discover", Icon: IconDiscover },
  { href: "/projects", label: "projects", Icon: IconProjects },
  { href: "/fundi", label: "fundi", Icon: IconFundi },
  { href: "/inbox", label: "inbox", Icon: IconInbox },
];

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(href + "/");
}

/** Mobile tab bar. Turns black on fundi, like the Figma. A short bar slides to the active tab. */
export function TabBar({ unread }: { unread: number }) {
  const active = useActive();
  const dark = active("/fundi");
  const idx = TABS.findIndex((t) => active(t.href));
  return (
    <nav className={clsx("fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] transition-colors duration-300 lg:hidden", dark ? "border-white/10 bg-night" : "border-line bg-white/90 backdrop-blur-xl")}>
      <div className="relative mx-auto max-w-[480px]">
        <span aria-hidden className="tab-ind absolute top-0 left-0 flex w-1/4 justify-center" style={{ transform: `translateX(${Math.max(idx, 0) * 100}%)`, opacity: idx < 0 ? 0 : 1 }}>
          <span className={clsx("-mt-px h-[2px] w-7 rounded-full transition-colors duration-300", dark ? "bg-mint" : "bg-cobalt")} />
        </span>
        <ul className="grid grid-cols-4">
          {TABS.map(({ href, label, Icon }) => {
            const on = active(href);
            return (
              <li key={href}>
                <Link href={href} transitionTypes={T.module} aria-current={on ? "page" : undefined} className={clsx("group relative flex h-[60px] flex-col items-center justify-center gap-1 transition-colors duration-200", on ? (href === "/fundi" ? "text-mint" : "text-cobalt") : dark ? "text-white/45" : "text-grey")}>
                  <span className={clsx("transition-transform duration-300 [transition-timing-function:var(--ease-spring)] group-active:scale-90", on && "-translate-y-px scale-[1.06]")}><Icon /></span>
                  <span className={clsx("text-[10px] transition-[font-weight]", on && "font-medium")}>{label}</span>
                  {href === "/inbox" && unread > 0 && <span className="absolute right-[calc(50%-16px)] top-2.5 size-2 rounded-full bg-red ring-2 ring-white" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

export type SeasonMini = { name: string; week: number; weeks: number; demoInDays: number } | null;

/** Desktop shell: turns the whole page black on fundi, like Figma 11.03. */
export function AppShell({ children }: { children: ReactNode }) {
  const dark = useActive()("/fundi");
  return <div className={clsx("min-h-dvh lg:pl-[240px]", dark ? "lg:bg-night" : "app-desk lg:bg-fog")}>{children}</div>;
}

/** Desktop sidebar (Figma 11 + 19): wordmark, 4 tabs, season mini, post, me. 240 wide. */
export function Sidebar({ unread, viewer, season }: { unread: number; viewer: { name: string; avatarUrl: string | null; plan: string }; season: SeasonMini }) {
  const active = useActive();
  const dark = active("/fundi");
  const idx = TABS.findIndex((t) => active(t.href));
  return (
    <aside className={clsx("fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r px-4 pb-5 pt-7 lg:flex", dark ? "border-white/10 bg-night text-white" : "border-line bg-white")}>
      <Link href="/discover" className="t-label px-3 text-[12px] font-medium uppercase tracking-[0.18em]" style={{ textTransform: "uppercase" }}>fundador</Link>
      <ul className="relative mt-9 space-y-1.5">
        {/* one pill that slides to the active tab */}
        <span aria-hidden className={clsx("tab-ind absolute inset-x-0 top-0 h-[38px] rounded-[10px]", dark ? "bg-night2" : "bg-cobalt-tint")} style={{ transform: `translateY(${Math.max(idx, 0) * 44}px)`, opacity: idx < 0 ? 0 : 1 }} />
        {TABS.map(({ href, label, Icon }) => {
          const on = active(href);
          const fundi = href === "/fundi";
          return (
            <li key={href} className="relative">
              <Link
                href={href}
                transitionTypes={T.module}
                aria-current={on ? "page" : undefined}
                className={clsx(
                  "group flex h-[38px] items-center gap-2.5 rounded-[10px] px-3 text-[14px] transition-colors duration-200",
                  on ? (fundi ? "text-mint" : "text-cobalt") : dark ? "text-white/55 hover:bg-white/5 hover:text-white" : "text-grey hover:bg-ink/[.035] hover:text-ink",
                )}
              >
                <span className="transition-transform duration-300 [transition-timing-function:var(--ease-spring)] group-hover:scale-105 group-active:scale-90"><Icon size={20} /></span>
                <span className={clsx(on && "font-medium")}>{label}</span>
                {href === "/inbox" && unread > 0 && <span className="t-label ml-auto grid h-5 min-w-5 place-items-center rounded-pill bg-red px-1.5 text-white">{unread}</span>}
              </Link>
            </li>
          );
        })}
      </ul>

      {season && (
        <Link href="/projects" transitionTypes={T.module} className={clsx("press mt-11 block rounded-card p-3.5", dark ? "bg-night2 hover:bg-[#232329]" : "bg-fog hover:bg-[#ebebee]")}>
          <p className={clsx("t-label", dark ? "text-white/45" : "text-grey")}>{season.name}</p>
          <p className="mt-1 text-[17px] font-medium tracking-tight">week {String(season.week).padStart(2, "0")} / {season.weeks}</p>
          <div className="mt-3 flex gap-1">
            {Array.from({ length: season.weeks }).map((_, i) => (
              <span key={i} className={clsx("h-1 flex-1 overflow-hidden rounded-full", dark ? "bg-white/12" : "bg-line")}>
                {i < season.week && <span className={clsx("block h-full rounded-full", i === season.week - 1 ? "bar-now" : "bar-fill", dark ? "bg-mint" : "bg-cobalt")} style={{ ["--i" as string]: i }} />}
              </span>
            ))}
          </div>
          <p className={clsx("t-label mt-3", dark ? "text-white/45" : "text-grey")}>demo day in {season.demoInDays} days</p>
        </Link>
      )}

      <Link href="/post" className={clsx("group mt-4 flex h-[38px] items-center gap-2.5 rounded-[10px] px-3 text-[14px] transition-colors", dark ? "text-white/55 hover:text-white" : "text-grey hover:bg-ink/[.035] hover:text-ink")}>
        <span className="transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover:rotate-90"><IconPlus size={20} /></span> post your idea
      </Link>

      <div className="mt-auto space-y-1">
        <Link href="/settings" transitionTypes={T.module} className={clsx("flex h-[34px] transition-colors items-center rounded-[10px] px-3 text-[13px]", active("/settings") ? "bg-cobalt-tint text-cobalt" : dark ? "text-white/45 hover:text-white" : "text-grey hover:text-ink")}>settings</Link>
        <Link href="/profile" transitionTypes={T.module} className={clsx("flex items-center gap-2.5 rounded-[10px] p-2 transition-colors", dark ? "hover:bg-night2" : "hover:bg-fog", active("/profile") && (dark ? "bg-night2" : "bg-fog"))}>
          <Avatar src={viewer.avatarUrl} name={viewer.name || "you"} size={32} />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{viewer.name || "add your name"}</p>
            <p className={clsx("t-label", dark ? "text-white/45" : "text-grey")}>{viewer.plan === "none" ? "no plan" : viewer.plan}</p>
          </div>
        </Link>
      </div>
    </aside>
  );
}

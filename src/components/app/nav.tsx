"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { IconDiscover, IconFundi, IconInbox, IconProjects } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/bits";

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

/** Mobile tab bar. Turns black on fundi, like the Figma. */
export function TabBar({ unread }: { unread: number }) {
  const active = useActive();
  const dark = active("/fundi");
  return (
    <nav className={clsx("fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] lg:hidden", dark ? "border-white/10 bg-night" : "border-line bg-white/95 backdrop-blur")}>
      <ul className="mx-auto grid max-w-[480px] grid-cols-4">
        {TABS.map(({ href, label, Icon }) => {
          const on = active(href);
          return (
            <li key={href}>
              <Link href={href} className={clsx("relative flex h-[60px] flex-col items-center justify-center gap-1", on ? (href === "/fundi" ? "text-mint" : "text-cobalt") : dark ? "text-white/45" : "text-grey")}>
                <Icon />
                <span className="text-[10px]">{label}</span>
                {href === "/inbox" && unread > 0 && <span className="absolute right-[calc(50%-16px)] top-2.5 size-2 rounded-full bg-red" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Desktop sidebar (Figma 11 · desktop). */
export function Sidebar({ unread, viewer }: { unread: number; viewer: { name: string; avatarUrl: string | null; plan: string } }) {
  const active = useActive();
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-[232px] flex-col border-r border-line bg-white px-4 py-6 lg:flex">
      <Link href="/discover" className="mb-8 flex items-center gap-2 px-2">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><ellipse cx="12" cy="12.5" rx="10" ry="3.8" fill="none" stroke="#2433ff" strokeWidth="1.8" strokeDasharray="0.1 2.4" strokeLinecap="round" /><line x1="12" y1="1.5" x2="12" y2="22.5" stroke="#2433ff" strokeWidth="1.8" strokeDasharray="0.1 2.4" strokeLinecap="round" /></svg>
        <span className="text-[15px] font-medium tracking-tight">fundador</span>
      </Link>
      <ul className="space-y-0.5">
        {TABS.map(({ href, label, Icon }) => {
          const on = active(href);
          return (
            <li key={href}>
              <Link href={href} className={clsx("flex h-10 items-center gap-3 rounded-[10px] px-2.5 text-[14px]", on ? "bg-fog text-ink" : "text-grey hover:text-ink")}>
                <Icon size={18} className={on ? (href === "/fundi" ? "text-[#12935b]" : "text-cobalt") : ""} />
                {label}
                {href === "/inbox" && unread > 0 && <span className="t-label ml-auto rounded-pill bg-red px-1.5 text-white">{unread}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href="/post" className="mt-6 flex h-10 items-center justify-center gap-2 rounded-pill bg-cobalt text-[14px] font-medium text-white">+ post your idea</Link>
      <Link href="/profile" className="mt-auto flex items-center gap-2.5 rounded-[10px] p-2 hover:bg-fog">
        <Avatar src={viewer.avatarUrl} name={viewer.name} size={30} />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium">{viewer.name}</p>
          <p className="t-label text-grey">{viewer.plan === "none" ? "no plan" : viewer.plan}</p>
        </div>
      </Link>
    </aside>
  );
}

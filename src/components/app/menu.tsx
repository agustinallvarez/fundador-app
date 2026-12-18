import Link from "next/link";
import { clsx } from "clsx";
import type { ReactNode } from "react";

export type MenuItem = { label: string; href: string; danger?: boolean };

/** "…" menu with no client JS: a <details> popover (Figma 14.02, 16.01). */
export function Menu({ items, className, label = "more", trigger }: { items: MenuItem[]; className?: string; label?: string; trigger?: ReactNode }) {
  return (
    <details className={clsx("group relative", className)}>
      <summary aria-label={label} className="grid size-11 cursor-pointer list-none place-items-center text-ink [&::-webkit-details-marker]:hidden">
        {trigger ?? <span className="flex gap-[3px]"><i className="size-[3.5px] rounded-full bg-current" /><i className="size-[3.5px] rounded-full bg-current" /><i className="size-[3.5px] rounded-full bg-current" /></span>}
      </summary>
      <div className="anim-rise absolute right-1 top-11 z-40 min-w-[180px] rounded-[14px] border border-line bg-white py-1.5 shadow-[0_12px_32px_rgba(11,11,13,.10)]">
        {items.map((i) => (
          <Link key={i.label} href={i.href} className={clsx("block px-4 py-2 text-[14px] hover:bg-fog", i.danger && "text-red")}>{i.label}</Link>
        ))}
      </div>
    </details>
  );
}

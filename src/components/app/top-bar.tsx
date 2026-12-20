import Link from "next/link";
import type { ReactNode } from "react";
import { IconBack, IconClose } from "@/components/ui/icons";

/**
 * Detail screen bar. Mobile: centered title with back/close (sticky).
 * Desktop: a left-aligned breadcrumb row ("← title") above the page, actions on the right.
 */
export function TopBar({ back, title, right, close, dark }: { back?: string; title?: string; right?: ReactNode; close?: boolean; dark?: boolean }) {
  return (
    <header
      className={`topbar sticky top-0 z-30 grid h-14 grid-cols-[44px_1fr_44px] items-center px-2 lg:static lg:flex lg:h-auto lg:gap-1 lg:px-8 lg:pb-1 lg:pt-8 ${dark ? "bg-night lg:bg-transparent" : "bg-white/95 lg:bg-transparent"}`}
    >
      {back ? (
        <Link href={back} aria-label={close ? "close" : "back"} className={`grid size-11 place-items-center rounded-full lg:size-9 ${dark ? "text-white lg:hover:bg-white/10" : "lg:hover:bg-ink/5"}`}>
          {close ? <IconClose /> : <IconBack />}
        </Link>
      ) : <span className="lg:hidden" />}
      <p className={`truncate text-center text-[15px] font-medium lg:text-left lg:text-[13px] ${dark ? "text-white lg:text-white/60" : "lg:text-grey"}`}>{title}</p>
      <div className="flex justify-end lg:ml-auto">{right}</div>
    </header>
  );
}

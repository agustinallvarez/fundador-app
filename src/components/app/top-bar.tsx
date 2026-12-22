import Link from "next/link";
import type { ReactNode } from "react";
import { IconBack, IconClose } from "@/components/ui/icons";
import { T } from "./route-transition";

/**
 * Detail screen bar. Mobile: centered title with back/close (sticky).
 * Desktop: a left-aligned breadcrumb row ("← title") above the page, actions on the right.
 */
export function TopBar({ back, title, right, close, dark }: { back?: string; title?: string; right?: ReactNode; close?: boolean; dark?: boolean }) {
  return (
    <header
      className={`topbar sticky top-[env(safe-area-inset-top)] z-30 grid h-14 grid-cols-[44px_1fr_44px] items-center px-2 lg:static lg:flex lg:h-auto lg:gap-1 lg:px-8 lg:pb-1 lg:pt-8 ${dark ? "bg-night/90 backdrop-blur-xl lg:bg-transparent lg:backdrop-blur-none" : "bg-white/85 backdrop-blur-xl lg:bg-transparent lg:backdrop-blur-none"}`}
    >
      {back ? (
        <Link href={back} transitionTypes={T.back} aria-label={close ? "close" : "back"} className={`group grid size-11 place-items-center rounded-full transition-colors active:scale-90 lg:size-9 ${dark ? "text-white lg:hover:bg-white/10" : "lg:hover:bg-ink/5"}`}>
          <span className={`transition-transform duration-300 [transition-timing-function:var(--ease-out)] ${close ? "group-hover:rotate-90" : "group-hover:-translate-x-0.5"}`}>{close ? <IconClose /> : <IconBack />}</span>
        </Link>
      ) : <span className="lg:hidden" />}
      <p className={`truncate text-center text-[15px] font-medium lg:text-left lg:text-[13px] ${dark ? "text-white lg:text-white/60" : "lg:text-grey"}`}>{title}</p>
      <div className="flex justify-end lg:ml-auto">{right}</div>
    </header>
  );
}

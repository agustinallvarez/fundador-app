import Link from "next/link";
import type { ReactNode } from "react";
import { IconBack, IconClose } from "@/components/ui/icons";

/** Centered title bar with back/close, used on detail screens. */
export function TopBar({ back, title, right, close, dark }: { back?: string; title?: string; right?: ReactNode; close?: boolean; dark?: boolean }) {
  return (
    <header className="sticky top-0 z-30 grid h-14 grid-cols-[44px_1fr_44px] items-center px-2" style={{ background: dark ? "var(--color-night)" : "rgba(255,255,255,.95)" }}>
      {back ? (
        <Link href={back} aria-label={close ? "close" : "back"} className={`grid size-11 place-items-center ${dark ? "text-white" : ""}`}>
          {close ? <IconClose /> : <IconBack />}
        </Link>
      ) : <span />}
      <p className={`truncate text-center text-[15px] font-medium ${dark ? "text-white" : ""}`}>{title}</p>
      <div className="flex justify-end">{right}</div>
    </header>
  );
}

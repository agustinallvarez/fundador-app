import Link from "next/link";
import { clsx } from "clsx";
import type { ReactNode } from "react";

/** Settings row (Figma 13.06). Pass href for a link, or action for a form button. */
export function Row({ title, sub, href, action, tone }: { title: string; sub?: string | null; href?: string; action?: () => Promise<void>; tone?: "red" | "cobalt" }) {
  const body = (
    <>
      <div className="flex-1 text-left">
        <p className={clsx("text-[15px]", tone === "red" && "text-red", tone === "cobalt" && "text-cobalt")}>{title}</p>
        {sub && <p className="t-label mt-0.5 text-grey">{sub}</p>}
      </div>
      {!tone && <span className="text-grey">›</span>}
    </>
  );
  const cls = "flex w-full items-center gap-3 py-3.5";
  if (href) return <Link href={href} className={cls}>{body}</Link>;
  if (action) return <form action={action}><button className={cls}>{body}</button></form>;
  return <div className={cls}>{body}</div>;
}

/** Vertical timeline (Figma 13.03). */
export function Timeline({ items }: { items: { when: string; what: string; on?: boolean }[] }) {
  return (
    <ol className="relative mt-6 space-y-5 pl-6">
      <span className="absolute bottom-2 left-[5px] top-2 w-px bg-line" />
      {items.map((i) => (
        <li key={i.when} className="relative">
          <span className={clsx("absolute -left-6 top-0.5 size-[11px] rounded-full border-2 border-cobalt", i.on ? "bg-cobalt" : "bg-white")} />
          <p className="t-label text-grey">{i.when}</p>
          <p className="t-small mt-0.5">{i.what}</p>
        </li>
      ))}
    </ol>
  );
}

export function Dot({ tone }: { tone: "mint" | "amber" | "red" | "cobalt" }) {
  const c = { mint: "bg-mint", amber: "bg-[#ffb020]", red: "bg-red", cobalt: "bg-cobalt" }[tone];
  return <span className={clsx("inline-block size-2 rounded-full", c)} />;
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-10 space-y-2.5">{children}</div>;
}

type V = "primary" | "secondary" | "mint" | "danger" | "ghost-white";
const VARIANTS: Record<V, string> = {
  primary: "bg-cobalt text-white hover:bg-[#1a28e6]",
  secondary: "bg-white text-ink border border-line hover:border-ink/30",
  mint: "bg-mint text-ink hover:bg-[#3fd894]",
  danger: "bg-white text-red border border-line hover:border-red/40",
  "ghost-white": "bg-transparent text-white hover:underline",
};
export const btn = (v: V = "primary") =>
  clsx("inline-flex h-12 w-full items-center justify-center rounded-pill px-6 text-[15px] font-medium transition-colors", VARIANTS[v]);

/** A one-button form for a server action. */
export function ActionButton({ action, children, variant = "primary" }: { action: () => Promise<void>; children: ReactNode; variant?: V }) {
  return <form action={action}><button className={btn(variant)}>{children}</button></form>;
}

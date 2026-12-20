import { clsx } from "clsx";
import Image from "next/image";
import type { ReactNode } from "react";
import type { Spot } from "@/lib/types";

/** Mono lowercase label, e.g. "season i · week 03". */
export function Label({ children, className, tone = "grey" }: { children: ReactNode; className?: string; tone?: "grey" | "cobalt" | "mint" | "red" | "white" }) {
  const c = { grey: "text-grey", cobalt: "text-cobalt", mint: "text-mint", red: "text-red", white: "text-white/60" }[tone];
  return <p className={clsx("t-label", c, className)}>{children}</p>;
}

type ChipTone = "neutral" | "cobalt" | "mint" | "red" | "dark";
/** live: a pulsing dot in front, for things that are happening now (open spot, live, on track). */
export function Chip({ children, tone = "neutral", className, live }: { children: ReactNode; tone?: ChipTone; className?: string; live?: boolean }) {
  const c = {
    neutral: "bg-fog text-grey",
    cobalt: "bg-cobalt-tint text-cobalt",
    mint: "bg-mint-tint text-[#12935b]",
    red: "bg-red-tint text-red",
    dark: "bg-ink text-white",
  }[tone];
  return (
    <span className={clsx("t-label inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 transition-colors duration-200", c, className)}>
      {live && <span className="live-dot size-[5px]!" aria-hidden />}
      {children}
    </span>
  );
}

export function Avatar({ src, name, size = 28, ring, className }: { src: string | null; name: string; size?: number; ring?: boolean; className?: string }) {
  const style = { width: size, height: size };
  const cls = clsx("shrink-0 rounded-full object-cover", ring && "ring-2 ring-white", className);
  if (src) return <Image src={src} alt={name} width={size} height={size} className={cls} style={style} />;
  return (
    <span className={clsx(cls, "inline-grid place-items-center bg-cobalt-tint text-cobalt font-medium")} style={{ ...style, fontSize: size * 0.42 }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Overlapping faces; they spread apart a little when the card under them is hovered (.group). */
export function AvatarStack({ people, size = 24, openSpots = 0 }: { people: { name: string; avatarUrl: string | null }[]; size?: number; openSpots?: number }) {
  return (
    <div className="flex items-center">
      {people.map((p, i) => (
        <Avatar key={i} src={p.avatarUrl} name={p.name} size={size} ring className={clsx("transition-[margin] duration-300 [transition-timing-function:var(--ease-out)]", i && "-ml-1.5 group-hover:-ml-0.5")} />
      ))}
      {Array.from({ length: openSpots }).map((_, i) => (
        <span key={`o${i}`} className="-ml-1.5 grid place-items-center rounded-full border border-dashed border-cobalt bg-white text-cobalt transition-[margin] duration-300 [transition-timing-function:var(--ease-out)] group-hover:-ml-0.5" style={{ width: size, height: size }}>
          <span className="text-[11px] leading-none opacity-0 transition-opacity duration-200 group-hover:opacity-100">+</span>
        </span>
      ))}
    </div>
  );
}

/** ●●●○ filled vs open spots. The dashed dot = what the team is missing. */
export function SpotDots({ spots, label = true }: { spots: Spot[]; label?: boolean }) {
  const open = spots.filter((s) => !s.filledBy);
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-[3px]">
        {spots.map((s) => (
          <span key={s.id} className={clsx("size-[7px] rounded-full transition-transform duration-300", s.filledBy ? "bg-ink" : "border border-dashed border-cobalt group-hover:scale-125")} />
        ))}
      </div>
      {label && open.length > 0 && (
        <span className="t-label text-grey">
          {open.map((s) => s.skill).join(" + ")} spot{open.length > 1 ? "s" : ""} open
        </span>
      )}
    </div>
  );
}

/** Thin segmented progress bar: one segment per week. Fills left to right on arrival; this week breathes. */
export function WeekBar({ week, weeks = 8, tone = "cobalt", animate = true }: { week: number; weeks?: number; tone?: "cobalt" | "mint"; animate?: boolean }) {
  const fill = tone === "mint" ? "bg-mint" : "bg-cobalt";
  return (
    <div className="flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={weeks} aria-valuenow={week} aria-label={`week ${week} of ${weeks}`}>
      {Array.from({ length: weeks }).map((_, i) => (
        <span key={i} className={clsx("h-[3px] flex-1 overflow-hidden rounded-full", tone === "mint" ? "bg-white/15" : "bg-line")}>
          {i < week && <span className={clsx("block h-full rounded-full", fill, animate && (i === week - 1 ? "bar-now" : "bar-fill"))} style={{ ["--i" as string]: i }} />}
        </span>
      ))}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={clsx("border-line", className)} />;
}

/** Empty state: a dashed open spot (the brand's "someone is missing" mark), a line of copy, the next step. */
export function Empty({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="anim-rise flex flex-col items-center px-6 py-14 text-center">
      <span aria-hidden className="relative mb-7 grid size-20 place-items-center rounded-full border border-dashed border-cobalt/50">
        <span className="size-10 rounded-full border border-cobalt/40" />
        <span className="absolute -right-0.5 top-2 size-2.5 rounded-full bg-mint" />
      </span>
      <p className="t-h2">{title}</p>
      {body && <p className="t-small mt-2 max-w-[260px] text-grey">{body}</p>}
      {children && <div className="mt-6 w-full max-w-[300px] space-y-2">{children}</div>}
    </div>
  );
}

/**
 * Avatar with a thin ring that shows how much of this week's work is done.
 * cobalt = in progress · mint = all done · red = something is late. The arc draws in on arrival.
 */
export function ProgressAvatar({ src, name, size = 40, done, total, late }: { src: string | null; name: string; size?: number; done: number; total: number; late?: boolean }) {
  const stroke = 2;
  const box = size + 8;
  const r = (box - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  const color = late ? "var(--color-red)" : total && done === total ? "var(--color-mint)" : "var(--color-cobalt)";
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: box, height: box }}>
      <svg width={box} height={box} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={box / 2} cy={box / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        {pct > 0 && (
          <circle
            cx={box / 2} cy={box / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
            className="ring-draw" style={{ ["--c" as string]: c }}
          />
        )}
      </svg>
      <Avatar src={src} name={name} size={size} />
    </span>
  );
}

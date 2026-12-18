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
export function Chip({ children, tone = "neutral", className }: { children: ReactNode; tone?: ChipTone; className?: string }) {
  const c = {
    neutral: "bg-fog text-grey",
    cobalt: "bg-cobalt-tint text-cobalt",
    mint: "bg-mint-tint text-[#12935b]",
    red: "bg-red-tint text-red",
    dark: "bg-ink text-white",
  }[tone];
  return <span className={clsx("t-label inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-pill px-2.5", c, className)}>{children}</span>;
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

export function AvatarStack({ people, size = 24, openSpots = 0 }: { people: { name: string; avatarUrl: string | null }[]; size?: number; openSpots?: number }) {
  return (
    <div className="flex items-center">
      {people.map((p, i) => (
        <Avatar key={i} src={p.avatarUrl} name={p.name} size={size} ring className={i ? "-ml-1.5" : ""} />
      ))}
      {Array.from({ length: openSpots }).map((_, i) => (
        <span key={`o${i}`} className="-ml-1.5 rounded-full border border-dashed border-cobalt bg-white" style={{ width: size, height: size }} />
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
          <span key={s.id} className={clsx("size-[7px] rounded-full", s.filledBy ? "bg-ink" : "border border-dashed border-cobalt")} />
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

/** Thin segmented progress bar: one segment per week. */
export function WeekBar({ week, weeks = 8, tone = "cobalt" }: { week: number; weeks?: number; tone?: "cobalt" | "mint" }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: weeks }).map((_, i) => (
        <span key={i} className={clsx("h-[3px] flex-1 rounded-full", i < week ? (tone === "mint" ? "bg-mint" : "bg-cobalt") : tone === "mint" ? "bg-white/15" : "bg-line")} />
      ))}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={clsx("border-line", className)} />;
}

export function Empty({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <p className="t-h2">{title}</p>
      {body && <p className="t-small mt-2 max-w-[260px] text-grey">{body}</p>}
      {children && <div className="mt-6 w-full max-w-[300px] space-y-2">{children}</div>}
    </div>
  );
}

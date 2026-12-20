import { clsx } from "clsx";
import type { ReactNode } from "react";
import { FundiMini } from "./fundi-mark";

/** Black card where fundi speaks. Black = fundi, always. */
export function FundiNote({ children, label = "fundi", meta, className, action }: { children: ReactNode; label?: string; meta?: string; className?: string; action?: ReactNode }) {
  return (
    <div className={clsx("fundi-edge anim-rise rounded-card bg-night p-4 text-white", className)}>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="t-label flex items-center gap-1.5 text-mint">
          <FundiMini /> {label}
        </span>
        {meta && <span className="t-label text-white/40">{meta}</span>}
      </div>
      <div className="t-small text-white/90">{children}</div>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

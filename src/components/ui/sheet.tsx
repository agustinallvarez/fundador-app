"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/** Bottom sheet on mobile, centred dialog on desktop. Closing goes back. */
export function Sheet({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  const router = useRouter();
  const close = onClose ?? (() => router.back());
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center" role="dialog" aria-modal>
      <button aria-label="close" className="anim-fade absolute inset-0 bg-ink/40 backdrop-blur-[3px]" onClick={close} />
      <div className="anim-sheet relative w-full max-w-[440px] rounded-t-[24px] bg-white px-5 shadow-[0_-20px_60px_-30px_rgba(11,11,13,.35)] pb-[max(20px,env(safe-area-inset-bottom))] pt-3 lg:rounded-[24px] lg:shadow-[0_30px_80px_-30px_rgba(11,11,13,.45)]">
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-line lg:hidden" />
        {children}
      </div>
    </div>
  );
}

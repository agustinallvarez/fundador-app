"use client";
import { usePathname } from "next/navigation";
import { useRef, useTransition } from "react";
import { sendMessage } from "@/app/actions";
import { IconSend } from "@/components/ui/icons";

export function Composer({ ideaId, placeholder = "message the team", dark, onSend, initial }: { ideaId: string; placeholder?: string; dark?: boolean; onSend?: (body: string) => void; initial?: string }) {
  const path = usePathname();
  const ref = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className={`sticky bottom-[60px] flex gap-2 px-4 py-3 lg:bottom-0 ${dark ? "bg-night" : "bg-white"}`}
      onSubmit={(e) => {
        e.preventDefault();
        const v = ref.current!.value;
        if (!v.trim()) return;
        ref.current!.value = "";
        onSend?.(v.trim());
        start(() => sendMessage(ideaId, v, path));
      }}
    >
      <input ref={ref} defaultValue={initial} maxLength={2000} placeholder={placeholder} className={`h-11 flex-1 rounded-pill px-4 text-[14px] outline-none ${dark ? "bg-night2 text-white placeholder:text-white/40" : "bg-fog"}`} />
      <button disabled={pending} aria-label="send" className={`grid size-11 place-items-center rounded-full ${dark ? "bg-mint text-ink" : "bg-cobalt text-white"}`}><IconSend /></button>
    </form>
  );
}

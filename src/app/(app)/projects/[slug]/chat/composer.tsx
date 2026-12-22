"use client";
import { usePathname } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { sendMessage } from "@/app/actions";
import { BLOCKED_MESSAGE, isObjectionable } from "@/lib/moderation";
import { IconSend } from "@/components/ui/icons";

export function Composer({ ideaId, placeholder = "message the team", dark, onSend, initial }: { ideaId: string; placeholder?: string; dark?: boolean; onSend?: (body: string) => void; initial?: string }) {
  const path = usePathname();
  const ref = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [blocked, setBlocked] = useState(false);
  return (
    <form
      className={`sticky bottom-[calc(60px+env(safe-area-inset-bottom))] flex flex-wrap gap-2 px-4 py-3 lg:bottom-0 ${dark ? "bg-night" : "bg-white"}`}
      onSubmit={(e) => {
        e.preventDefault();
        const v = ref.current!.value;
        if (!v.trim()) return;
        // same check on the server; here so the text stays in the box to edit
        if (isObjectionable(v)) return setBlocked(true);
        setBlocked(false);
        ref.current!.value = "";
        onSend?.(v.trim());
        start(async () => { await sendMessage(ideaId, v, path); });
      }}
    >
      {blocked && <p role="alert" className="t-small w-full text-red">{BLOCKED_MESSAGE}</p>}
      <input ref={ref} defaultValue={initial} maxLength={2000} placeholder={placeholder} className={`h-11 flex-1 rounded-pill px-4 text-[14px] outline-none ${dark ? "bg-night2 text-white placeholder:text-white/40" : "bg-fog"}`} />
      <button disabled={pending} aria-label="send" className={`grid size-11 place-items-center rounded-full ${dark ? "bg-mint text-ink" : "bg-cobalt text-white"}`}><IconSend /></button>
    </form>
  );
}

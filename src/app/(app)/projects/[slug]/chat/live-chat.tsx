"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/ui/bits";
import { FundiNote } from "@/components/ui/fundi-note";
import { isDemo } from "@/lib/env";
import { ago } from "@/lib/season";
import type { Message } from "@/lib/types";
import { Composer } from "./composer";

type Person = NonNullable<Message["user"]>;

/**
 * Team chat with live updates (module 4). Supabase realtime INSERTs on `messages`
 * for this idea are appended as they land; demo mode polls. Sends show instantly.
 */
export function LiveChat({ ideaId, viewerId, initial, members, draft }: { ideaId: string; viewerId: string; initial: Message[]; members: Person[]; draft?: string }) {
  const router = useRouter();
  // messages the server hasn't re-rendered yet: realtime arrivals + my optimistic sends
  const [extra, setExtra] = useState<Message[]>([]);
  const bottom = useRef<HTMLDivElement>(null);
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const list = useMemo(() => {
    const ids = new Set(initial.map((m) => m.id));
    const rest = extra.filter((m) =>
      m.id.startsWith("tmp-") ? !initial.some((x) => x.body === m.body && x.user?.id === m.user?.id && x.createdAt >= m.createdAt.slice(0, 16)) : !ids.has(m.id));
    return [...initial, ...rest];
  }, [initial, extra]);

  useEffect(() => {
    if (isDemo) {
      const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), 5000);
      return () => clearInterval(t);
    }
    let off = () => {};
    (async () => {
      const { createClient } = await import("@/lib/supabase/client");
      const sb = createClient();
      const ch = sb
        .channel(`chat:${ideaId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `idea_id=eq.${ideaId}` }, ({ new: r }) => {
          const row = r as { id: string; idea_id: string; user_id: string | null; body: string; created_at: string };
          const msg: Message = { id: row.id, ideaId: row.idea_id, user: row.user_id ? byId.get(row.user_id) ?? { id: row.user_id, name: "someone", avatarUrl: null } : null, body: row.body, createdAt: row.created_at };
          setExtra((cur) => {
            if (cur.some((m) => m.id === msg.id)) return cur;
            const i = cur.findIndex((m) => m.id.startsWith("tmp-") && m.body === msg.body && m.user?.id === msg.user?.id);
            return i >= 0 ? cur.map((m, j) => (j === i ? msg : m)) : [...cur, msg];
          });
        })
        .subscribe();
      off = () => void sb.removeChannel(ch);
    })();
    return () => off();
  }, [ideaId, byId, router]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [list.length]);

  const me = byId.get(viewerId) ?? { id: viewerId, name: "you", avatarUrl: null };
  return (
    <>
      <div className="flex-1 space-y-3 px-4 pb-4" aria-live="polite">
        {list.length === 0 && <p className="t-small pt-16 text-center text-grey">no messages yet. say hi to the team.</p>}
        {list.map((m) => {
          if (!m.user) {
            // "join: https://…" in a fundi message becomes a button (meeting set)
            const join = m.body.match(/^join: (https:\/\/\S+)$/m)?.[1];
            const text = join ? m.body.replace(/^join: \S+\n*/m, "") : m.body;
            return (
              <FundiNote key={m.id} meta={ago(m.createdAt)}
                action={join ? <a href={join} target="_blank" rel="noopener noreferrer" className="press t-small inline-flex h-9 items-center rounded-pill bg-mint px-4 font-medium text-ink hover:bg-[#3fd894]">join the call ↗</a> : undefined}>
                <span className="whitespace-pre-wrap">{text}</span>
              </FundiNote>
            );
          }
          const mine = m.user.id === viewerId;
          return (
            <div key={m.id} className={`flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
              {!mine && <Avatar src={m.user.avatarUrl} name={m.user.name} size={26} />}
              <p className={`max-w-[75%] whitespace-pre-wrap break-words rounded-[16px] px-3.5 py-2.5 text-[14px] ${mine ? "bg-cobalt text-white" : "bg-fog"} ${m.id.startsWith("tmp-") ? "opacity-60" : ""}`}>{m.body}</p>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <Composer
        ideaId={ideaId}
        initial={draft}
        onSend={(body) => setExtra((cur) => [...cur, { id: `tmp-${Date.now()}`, ideaId, user: me, body, createdAt: new Date().toISOString() }])}
      />
    </>
  );
}

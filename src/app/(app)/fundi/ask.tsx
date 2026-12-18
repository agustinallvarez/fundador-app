"use client";
import { useState } from "react";
import { Phi } from "@/components/ui/phi";
import { FundiMini } from "@/components/ui/fundi-mark";
import { IconSend } from "@/components/ui/icons";

const SUGGESTIONS = ["what's at risk this week?", "summarise last week", "draft the demo script"];

/** Ask fundi in plain words. Streams from /api/fundi (fundi module owns the prompt + tools). */
export function AskFundi({ ideaId, ideaTitle }: { ideaId: string; ideaTitle: string }) {
  const [q, setQ] = useState("");
  const [log, setLog] = useState<{ role: "you" | "fundi"; text: string }[]>([]);
  const [thinking, setThinking] = useState(false);

  async function ask(question: string) {
    if (!question.trim()) return;
    setLog((l) => [...l, { role: "you", text: question }, { role: "fundi", text: "" }]);
    setQ("");
    setThinking(true);
    try {
      const res = await fetch("/api/fundi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ideaId, question }) });
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value);
        setLog((l) => [...l.slice(0, -1), { role: "fundi", text: l[l.length - 1].text + chunk }]);
      }
    } finally {
      setThinking(false);
    }
  }

  return (
    <section className="mt-8">
      <p className="t-label text-white/40">ask fundi</p>
      <div className="mt-3 space-y-3">
        {log.map((m, i) =>
          m.role === "you" ? (
            <p key={i} className="ml-auto w-fit max-w-[80%] rounded-[16px] bg-cobalt px-3.5 py-2.5 text-[14px]">{m.text}</p>
          ) : (
            <div key={i}>
              <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi</p>
              <p className="t-body mt-1 whitespace-pre-wrap text-white/90">{m.text || "…"}</p>
            </div>
          ),
        )}
      </div>
      {!log.length && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(s)} className="t-label rounded-[8px] bg-night2 px-2.5 py-2 text-white/80">{s}</button>)}
        </div>
      )}
      {thinking && <p className="t-small mt-3 flex items-center gap-2 rounded-card bg-night2 px-3 py-2 text-white/70"><Phi size={22} color="#4be3a1" dots={120} thinking /> fundi is thinking…</p>}
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`ask anything about ${ideaTitle}`} className="h-11 flex-1 rounded-pill bg-night2 px-4 text-[14px] text-white outline-none placeholder:text-white/40" />
        <button aria-label="ask" className="grid size-11 place-items-center rounded-full bg-mint text-ink"><IconSend /></button>
      </form>
    </section>
  );
}

"use client";
import { useRef, useState, useTransition } from "react";
import { FundiMini } from "@/components/ui/fundi-mark";
import { FundiFigure } from "@/components/ui/fundi-figure";
import { IconSend } from "@/components/ui/icons";
import { answerFundi } from "./actions";
import { ChangeRows } from "./action";

const SUGGESTIONS = ["what's at risk this week?", "summarise last week", "draft the demo script"];
type Row = { label: string; from: string; to: string };
type Msg = { role: "you" | "fundi"; text: string; proposal?: { rows: Row[]; eventId: string | null; applied?: boolean } };

/** Ask fundi in plain words (Figma 05.03). Answers stream in; a concrete change comes as a card you can apply. */
export function AskFundi({ ideaId, ideaTitle, basic }: { ideaId: string; ideaTitle: string; basic?: boolean }) {
  const [q, setQ] = useState("");
  const [log, setLog] = useState<Msg[]>([]);
  const [state, setState] = useState<"ready" | "thinking" | "writing">("ready");
  const [limit, setLimit] = useState<string | null>(null);
  const [, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  const patchLast = (f: (m: Msg) => Msg) => setLog((l) => [...l.slice(0, -1), f(l[l.length - 1])]);

  async function ask(question: string) {
    if (!question.trim() || state !== "ready") return;
    const history = log.map(({ role, text }) => ({ role, text }));
    setLog((l) => [...l, { role: "you", text: question }, { role: "fundi", text: "" }]);
    setQ("");
    setState("thinking");
    try {
      const res = await fetch("/api/fundi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ideaId, question, history }) });
      if (!res.ok || !res.body) {
        const msg = res.status === 429 ? "you've used this week's 10 questions on fundi basic. they come back next week." : res.status === 402 ? "fundi needs a plan. start 7 days free." : "fundi lost the thread. try again.";
        if (res.status === 429) setLimit(msg);
        patchLast((m) => ({ ...m, text: msg }));
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as { t: string; v?: unknown; eventId?: string | null };
          if (ev.t === "text" || ev.t === "error") { setState("writing"); patchLast((m) => ({ ...m, text: m.text + String(ev.v) })); }
          if (ev.t === "proposal") patchLast((m) => ({ ...m, proposal: { rows: (ev.v as { rows: Row[] }).rows, eventId: ev.eventId ?? null } }));
        }
        end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
      }
    } finally {
      setState("ready");
    }
  }

  function apply(i: number) {
    const p = log[i].proposal;
    if (!p?.eventId) return;
    setLog((l) => l.map((m, k) => (k === i && m.proposal ? { ...m, proposal: { ...m.proposal, applied: true } } : m)));
    start(() => answerFundi(p.eventId!));
  }

  return (
    <section className="flex min-h-[calc(100dvh-56px-84px)] flex-col px-5 lg:min-h-[calc(100dvh-56px)]">
      {!log.length && (
        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          <FundiFigure state="ready" size={200} />
          <p className="t-small mt-2 max-w-[260px] text-white/60">{basic ? "ask about your own tasks. 10 questions a week on fundi basic." : `ask anything about ${ideaTitle}. answers come with a change you can apply.`}</p>
        </div>
      )}
      <div className="flex-1 space-y-4 pt-4">
        {log.map((m, i) =>
          m.role === "you" ? (
            <p key={i} className="ml-auto w-fit max-w-[80%] rounded-[16px] bg-cobalt px-3.5 py-2.5 text-[14px]">{m.text}</p>
          ) : (
            <div key={i}>
              <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi</p>
              <p className="t-body mt-1 whitespace-pre-wrap text-white/90">{m.text || "…"}</p>
              {m.proposal && (
                <div className="mt-3 rounded-card bg-night2 p-3">
                  <ChangeRows rows={m.proposal.rows} />
                  {m.proposal.applied
                    ? <p className="t-label mt-3 text-mint">applied · the team sees it in the chat</p>
                    : <button onClick={() => apply(i)} disabled={!m.proposal.eventId} className="mt-3 h-9 rounded-pill bg-mint px-4 text-[13px] font-medium text-ink">apply change</button>}
                </div>
              )}
            </div>
          ),
        )}
        <div ref={end} />
      </div>
      <div className="sticky bottom-[84px] space-y-2 bg-night pb-3 pt-2 lg:bottom-0">
        {!log.length && (
          <div className="flex flex-col items-start gap-2">
            {SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(s)} className="t-label rounded-[8px] bg-night2 px-2.5 py-2 text-white/80">{s}</button>)}
          </div>
        )}
        {state !== "ready" && (
          <p className="t-small flex items-center gap-2 rounded-card bg-night2 px-3 py-1.5 text-white/70">
            <FundiFigure state={state} size={34} /> {state === "thinking" ? "fundi is thinking…" : "fundi is writing…"}
          </p>
        )}
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} disabled={!!limit} placeholder={limit ?? `ask anything about ${ideaTitle}`} className="h-11 flex-1 rounded-pill bg-night2 px-4 text-[14px] text-white outline-none placeholder:text-white/40" />
          <button aria-label="ask" disabled={state !== "ready" || !!limit} className="grid size-11 place-items-center rounded-full bg-mint text-ink disabled:opacity-50"><IconSend /></button>
        </form>
      </div>
    </section>
  );
}

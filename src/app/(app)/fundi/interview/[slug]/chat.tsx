"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FundiMini } from "@/components/ui/fundi-mark";
import { FundiFigure } from "@/components/ui/fundi-figure";
import { IconSend } from "@/components/ui/icons";
import type { InterviewTurn } from "@/lib/fundi/types";
import { answerInterview } from "../../actions";

export function InterviewChat({ slug, turns, done }: { slug: string; turns: InterviewTurn[]; done: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [turns.length, optimistic]);
  const asked = turns.filter((t) => t.role === "fundi" && !t.help).length;

  function send(preset?: string) {
    const v = (preset ?? text).trim();
    if (!v) return;
    setText("");
    setOptimistic(v);
    start(async () => {
      await answerInterview(slug, v);
      setOptimistic(null);
      router.refresh();
    });
  }

  return (
    <div className="flex min-h-[calc(100dvh-56px-84px)] flex-col px-5 lg:mx-auto lg:min-h-[calc(100dvh-56px)] lg:max-w-[760px]">
      <div className="flex gap-1 pt-1">{Array.from({ length: 5 }, (_, i) => <span key={i} className={`h-[3px] flex-1 rounded-full ${i < (done ? 5 : asked - 1) ? "bg-mint" : i === asked - 1 ? "bg-mint/40" : "bg-white/10"}`} />)}</div>
      <p className="t-label mt-2 text-white/40">{done ? "all 5 answered" : `question ${Math.max(1, asked)} of 5 · short answers are fine`}</p>
      <div className="flex-1 space-y-4 pt-5">
        {turns.map((t, i) =>
          t.role === "you" ? (
            <p key={i} className="ml-auto w-fit max-w-[80%] rounded-[16px] bg-cobalt px-3.5 py-2.5 text-[14px]">{t.text}</p>
          ) : (
            <div key={i}><p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi</p><p className="t-body mt-1 text-white/90">{t.text}</p></div>
          ),
        )}
        {optimistic && <p className="ml-auto w-fit max-w-[80%] rounded-[16px] bg-cobalt px-3.5 py-2.5 text-[14px]">{optimistic}</p>}
        {pending && (
          <p className="t-small flex items-center gap-2 text-white/60"><FundiFigure state="thinking" size={34} /> {asked >= 5 ? "fundi is drafting your 12 weeks…" : "fundi is thinking…"}</p>
        )}
        <div ref={end} />
      </div>
      <div className="sticky bottom-[max(84px,calc(60px+env(safe-area-inset-bottom)))] bg-night pb-3 pt-2 lg:bottom-0">
        {done ? (
          <Link href={`/fundi/roadmap/${slug}`} className="flex h-12 items-center justify-center rounded-pill bg-mint text-[15px] font-medium text-ink">see the 12-week plan</Link>
        ) : (
          <>
          <button type="button" disabled={pending} onClick={() => send("i don't understand the question")} className="t-small mb-2 rounded-pill border border-white/15 px-3 py-1.5 text-white/70 hover:border-white/40 disabled:opacity-50">i don&apos;t get this question</button>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={800} placeholder="type your answer" className="h-11 flex-1 rounded-pill bg-night2 px-4 text-[14px] text-white outline-none placeholder:text-white/40" />
            <button aria-label="send" disabled={pending} className="grid size-11 place-items-center rounded-full bg-mint text-ink disabled:opacity-50"><IconSend /></button>
          </form>
          </>
        )}
      </div>
    </div>
  );
}

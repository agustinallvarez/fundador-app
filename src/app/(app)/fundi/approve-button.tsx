"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { answerFundi } from "./actions";

/** Big mint button that answers a fundi event and returns to the feed. */
export function AnswerButton({ eventId, choice, back, children, disabled }: { eventId: string; choice?: string; back: string; children: React.ReactNode; disabled?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending || disabled}
      onClick={() => start(async () => { await answerFundi(eventId, choice); router.push(back); })}
      className="h-12 w-full rounded-pill bg-mint text-[15px] font-medium text-ink disabled:opacity-40"
    >
      {pending ? "sending…" : children}
    </button>
  );
}

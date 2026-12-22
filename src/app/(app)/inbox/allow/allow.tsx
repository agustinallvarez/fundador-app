"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Phi } from "@/components/ui/phi";
import { enablePush } from "@/components/inbox/push";
import { savePush } from "@/app/inbox-actions";

const WHEN = [
  { k: "monday", tone: "text-cobalt", v: "your plan for the week" },
  { k: "when it matters", tone: "text-cobalt", v: "someone joins, a task slips" },
  { k: "never", tone: "text-red", v: "likes, follows or ads" },
];

export function AllowPush({ next }: { next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white px-6 pb-[calc(32px+env(safe-area-inset-bottom))] pt-[calc(40px+env(safe-area-inset-top))] lg:left-[232px]">
      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col">
        <div className="flex flex-1 items-center justify-center"><Phi size={200} color="#4be3a1" dots={900} /></div>
        <h1 className="t-title">want fundi to tap you on the shoulder?</h1>
        <dl className="mt-5 space-y-2.5">
          {WHEN.map((w) => (
            <div key={w.k}>
              <dt className={`t-label ${w.tone}`}>{w.k}</dt>
              <dd className="text-[14px]">{w.v}</dd>
            </div>
          ))}
        </dl>
        <Button
          className="mt-10" disabled={busy}
          onClick={async () => {
            setBusy(true);
            await enablePush(); // a "no" still lands here: the inbox keeps working
            router.replace(next);
          }}
        >
          {busy ? "…" : "turn on"}
        </Button>
        <button
          className="mt-3 h-11 text-[15px] text-cobalt"
          onClick={async () => {
            await savePush(null);
            router.replace(next);
          }}
        >
          not now
        </button>
      </div>
    </div>
  );
}

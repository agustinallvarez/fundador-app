"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { clsx } from "clsx";
import { Button } from "@/components/ui/button";
import { seenCelebration } from "@/app/inbox-actions";
import type { Celebration as C } from "@/lib/notify/types";
import { Phi } from "@/components/ui/phi";
import { SealBuild } from "./seal-build";

/**
 * Shown once on open (Figma 02.05a, 17.05, 17.06). One at a time; the next one waits
 * for the next screen. After the first-team seal we ask for push, because now a reason exists.
 */
export function Celebration({ item, askPush }: { item: C; askPush: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const [gone, setGone] = useState(false);
  const [built, setBuilt] = useState(false);
  const [, start] = useTransition();
  // the words never wait on the canvas: if the dots can't animate (hidden tab, slow device), the text still shows
  useEffect(() => { const t = setTimeout(() => setBuilt(true), 700); return () => clearTimeout(t); }, []);

  const close = (to?: string) => {
    setGone(true);
    start(async () => {
      await seenCelebration(item.type, item.id);
      if (to) router.push(to);
      else router.refresh();
    });
  };
  if (gone) return null;

  if (item.type === "nudge") {
    return (
      <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/35 p-4 pb-[calc(88px+env(safe-area-inset-bottom))] lg:items-center lg:pb-4" role="dialog" aria-modal aria-label={item.title}>
        <div className="anim-rise w-full max-w-[360px] rounded-[20px] bg-white p-5 text-center shadow-xl">
          <div className="flex justify-center"><Phi size={56} color="#4be3a1" dots={260} /></div>
          <p className="t-h2 mt-2">{item.title}</p>
          {item.body && <p className="t-small mt-1 text-grey">{item.body}</p>}
          <Button className="mt-4" onClick={() => close()}>nice</Button>
        </div>
      </div>
    );
  }

  if (item.type === "badge") {
    const reached = item.levels.filter((l) => l <= item.level);
    return (
      <div className="anim-fade fixed inset-0 z-[60] flex flex-col bg-night px-6 pb-[calc(32px+env(safe-area-inset-bottom))] pt-[calc(48px+env(safe-area-inset-top))] text-white lg:left-[240px]" role="dialog" aria-modal aria-label={item.title}>
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col">
          <div className="flex justify-center"><SealBuild size={260} tone="dark" onDone={() => setBuilt(true)} /></div>
          <div className={clsx("mt-auto transition-opacity duration-500", built ? "opacity-100" : "opacity-0")}>
            <p className="t-label text-[#7d86ff]">badge · {item.level} {item.code.replace(/_/g, " ")}</p>
            <h1 className="mt-2 text-[34px] font-medium leading-none tracking-[-0.045em]">{item.title}</h1>
            <p className="t-body mt-3 text-white/70">{item.body}</p>
            <div className="mt-6 flex gap-2.5">
              {item.levels.map((l) => (
                <span key={l} className={clsx("grid size-11 place-items-center rounded-full text-[14px]", reached.includes(l) ? "bg-mint text-ink" : "bg-night2 text-white/50")}>{l}</span>
              ))}
            </div>
            <Button variant="mint" className="mt-8" onClick={() => close("/profile/seals")}>see on my profile</Button>
            <button className="mt-3 h-11 w-full text-[15px] text-white/80" onClick={() => close()}>close</button>
          </div>
        </div>
      </div>
    );
  }

  // seal unlocked · "you joined harvest." — light layer over a still app
  const joined = item.code === "first_team" && item.ideaTitle;
  const pct = item.owners ? Math.round(100 / item.owners) : null;
  const next = askPush && item.code === "first_team" ? `/inbox/allow?next=${encodeURIComponent(item.ideaSlug ? `/projects/${item.ideaSlug}` : path)}` : undefined;
  return (
    <div className="anim-fade fixed inset-0 z-[60] flex flex-col bg-white/95 px-6 pb-[calc(32px+env(safe-area-inset-bottom))] pt-[calc(40px+env(safe-area-inset-top))] backdrop-blur-md lg:left-[240px] lg:justify-center" role="dialog" aria-modal aria-label={`seal unlocked · ${item.label}`}>
      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col lg:flex-none">
        <div className="flex flex-1 items-center justify-center lg:flex-none"><SealBuild size={300} onDone={() => setBuilt(true)} /></div>
        <div className={clsx("text-center transition-all duration-500", built ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")}>
          <p className="t-label text-cobalt">seal unlocked · {item.label}</p>
          <h1 className="t-title mt-3">{joined ? `you joined ${item.ideaTitle}.` : item.label + "."}</h1>
          <p className="t-body mt-2 text-grey">
            {joined && item.owners ? `${item.owners} owners · ${pct}% each. ` : item.ideaTitle ? `earned with ${item.ideaTitle}. ` : ""}
            your seal lives on your profile.
          </p>
          <Button className="mt-8" onClick={() => close(next)}>continue</Button>
        </div>
      </div>
    </div>
  );
}

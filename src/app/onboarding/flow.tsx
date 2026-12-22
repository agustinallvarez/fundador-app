"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { saveOnboarding } from "@/app/actions";
import { SKILLS, type Hours, type Skill } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";
import { FundiMini } from "@/components/ui/fundi-mark";
import { IconBack, IconCheck } from "@/components/ui/icons";
import { Phi } from "@/components/ui/phi";

const HOUR_OPTIONS: { v: Hours; label: string; hint: string }[] = [
  { v: "3-5", label: "3–5 hours", hint: "a side project" },
  { v: "6-10", label: "6–10 hours", hint: "steady progress" },
  { v: "10+", label: "10+ hours", hint: "all in" },
];

// Figma 01.04 – 01.06, then the soft paywall (20.01).
export function Onboarding({ initial }: { initial: { name: string; skills: Skill[]; hours: Hours | null; city: string } }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial.name);
  const [skills, setSkills] = useState<Skill[]>(initial.skills);
  const [hours, setHours] = useState<Hours>(initial.hours ?? "6-10");
  const [city, setCity] = useState(initial.city || "lisbon, portugal");
  const [pending, start] = useTransition();
  const dark = step === 3;
  const firstName = name.trim().split(" ")[0] || "there";

  const toggle = (s: Skill) => setSkills((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : cur.length < 2 ? [...cur, s] : [cur[1], s]));
  const finish = () => start(async () => { await saveOnboarding({ name: name.trim() || undefined, skills, hours, city }); router.push("/plans?for=onboarding"); });

  return (
    <div className={clsx("min-h-dvh transition-colors", dark ? "bg-night text-white" : "bg-white")}>
      <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-6 pb-8">
        <header className="flex h-14 items-center justify-between">
          <button aria-label="back" onClick={() => (step ? setStep(step - 1) : router.back())} className="-ml-2 grid size-10 place-items-center"><IconBack /></button>
          <span className={clsx("t-label", dark ? "text-white/50" : "text-grey")}>{step + 1} / 4</span>
        </header>
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map((i) => <span key={i} className={clsx("h-[3px] flex-1 rounded-full", i <= step ? (dark ? "bg-mint" : "bg-cobalt") : dark ? "bg-white/15" : "bg-line")} />)}
        </div>

        {step === 0 && (
          <section className="anim-rise mt-8 flex flex-1 flex-col">
            <h1 className="t-title">what&apos;s your name?</h1>
            <p className="t-small mt-1 text-grey">your team and fundi will call you this.</p>
            <label className="t-label mt-6 text-grey" htmlFor="name">first and last name</label>
            <input id="name" autoFocus autoComplete="name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && name.trim()) setStep(1); }} placeholder="e.g. marta ribeiro" className="mt-2 h-12 rounded-[12px] bg-fog px-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt" />
            <Button className="mt-auto" disabled={!name.trim()} onClick={() => setStep(1)}>continue</Button>
          </section>
        )}

        {step === 1 && (
          <section className="anim-rise mt-8 flex flex-1 flex-col">
            <h1 className="t-title">what do you bring?</h1>
            <p className="t-small mt-1 text-grey">pick up to two. ideas will ask for these.</p>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              {SKILLS.map((s) => {
                const on = skills.includes(s);
                return (
                  <button key={s} onClick={() => toggle(s)} className={clsx("relative h-[76px] rounded-card border p-3 text-left", on ? "border-cobalt bg-cobalt-tint/60" : "border-line")}>
                    <span className={clsx("t-label tracking-[0.2em]", on ? "text-cobalt" : "text-line")}>{on ? "●●●●" : "○○○○"}</span>
                    <span className={clsx("mt-3 block text-[14px]", on && "text-cobalt")}>{s}</span>
                    <span className={clsx("absolute right-3 top-3 grid size-[18px] place-items-center rounded-full border", on ? "border-cobalt bg-cobalt text-white" : "border-line")}>{on && <IconCheck size={10} />}</span>
                  </button>
                );
              })}
            </div>
            <p className="t-label mt-3 text-grey">{skills.length} of 2 selected</p>
            <Button className="mt-auto" disabled={!skills.length} onClick={() => setStep(2)}>continue</Button>
          </section>
        )}

        {step === 2 && (
          <section className="anim-rise mt-8 flex flex-1 flex-col">
            <h1 className="t-title">how much time per week?</h1>
            <p className="t-small mt-1 text-grey">you can change it any time.</p>
            <div className="mt-6 space-y-2.5">
              {HOUR_OPTIONS.map((o) => (
                <button key={o.v} onClick={() => setHours(o.v)} className={clsx("flex w-full items-center justify-between rounded-card border p-4 text-left", hours === o.v ? "border-cobalt bg-cobalt-tint/60" : "border-line")}>
                  <div><p className={clsx("text-[15px]", hours === o.v && "text-cobalt")}>{o.label}</p><p className="t-label text-grey">{o.hint}</p></div>
                  <span className={clsx("grid size-5 place-items-center rounded-full border", hours === o.v ? "border-cobalt bg-cobalt text-white" : "border-line")}>{hours === o.v && <IconCheck size={11} />}</span>
                </button>
              ))}
            </div>
            <label className="t-label mt-6 text-grey" htmlFor="city">city</label>
            <input id="city" value={city} onChange={(e) => setCity(e.target.value)} className="mt-2 h-12 rounded-[12px] bg-fog px-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt" />
            <FundiNote className="mt-5">i use this to size your tasks to your week. nothing else.</FundiNote>
            <Button className="mt-auto" onClick={() => setStep(3)}>continue</Button>
          </section>
        )}

        {step === 3 && (
          <section className="anim-rise flex flex-1 flex-col">
            <div className="flex justify-center py-6"><Phi size={230} color="#4be3a1" /></div>
            <p className="t-label text-mint">fundi · your ai team lead</p>
            <h1 className="t-title mt-1">hi {firstName}. i keep your team moving.</h1>
            <ul className="mt-5 space-y-2.5 text-[14px] text-white/85">
              {["plans each week with your team", "checks in every friday, two minutes", "follows up when something slips", "never decides for you: you approve"].map((t) => (
                <li key={t} className="flex items-center gap-2.5"><FundiMini />{t}</li>
              ))}
            </ul>
            <Button variant="white" className="mt-auto" disabled={pending} onClick={finish}>{pending ? "one sec…" : `show me ideas for ${skills[0] ?? "you"}`}</Button>
          </section>
        )}
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState, useTransition } from "react";
import { savePrefs } from "@/app/inbox-actions";
import { Label } from "@/components/ui/bits";
import { Toggle } from "@/components/inbox/toggle";
import { disablePush, enablePush, pushState } from "@/components/inbox/push";
import type { NotificationPrefs, PrefToggle } from "@/lib/notify/types";

const ROWS: { key: PrefToggle; title: string; sub: string }[] = [
  { key: "mondayPlan", title: "monday plan", sub: "8:00, every monday" },
  { key: "joins", title: "someone joined or left", sub: "your projects" },
  { key: "slipped", title: "something slipped", sub: "only tasks that block others" },
  { key: "fridayRecap", title: "friday recap", sub: "17:00" },
  { key: "demoDay", title: "demo day reminders", sub: "1 week, 1 day, 1 hour" },
  { key: "newIdeas", title: "new ideas that fit", sub: "max 1 a week" },
];

export function SettingsForm({ initial }: { initial: NotificationPrefs }) {
  const [p, setP] = useState(initial);
  const [push, setPush] = useState<"on" | "off" | "denied" | "unsupported" | "…">("…");
  const [, start] = useTransition();

  useEffect(() => {
    pushState().then(setPush);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== initial.tz) start(() => savePrefs({ tz }));
  }, [initial.tz]);

  const set = (patch: Partial<NotificationPrefs>) => {
    setP((cur) => ({ ...cur, ...patch }));
    start(() => savePrefs(patch));
  };

  return (
    <>
      <div className="flex items-center justify-between border-b border-line py-4">
        <div>
          <p className="text-[14px]">push on this device</p>
          <p className="t-label text-grey">
            {push === "denied" ? "blocked in your browser settings" : push === "unsupported" ? "add fundador to your home screen first" : "people waiting on you, deadlines"}
          </p>
        </div>
        <Toggle
          label="push on this device" on={push === "on"} disabled={push === "denied" || push === "unsupported" || push === "…"}
          onChange={async (v) => {
            if (v) setPush(await enablePush());
            else { await disablePush(); setPush("off"); }
          }}
        />
      </div>

      <ul>
        {ROWS.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-4 border-b border-line py-4">
            <div>
              <p className="text-[14px]">{r.title}</p>
              <p className="t-label text-grey">{r.sub}</p>
            </div>
            <Toggle label={r.title} on={p[r.key]} onChange={(v) => set({ [r.key]: v })} />
          </li>
        ))}
      </ul>

      <div className="border-b border-line py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[14px]">quiet hours</p>
            <p className="t-label text-grey">nothing but people waiting on you</p>
          </div>
          <Toggle label="quiet hours" on={p.quietOn} onChange={(v) => set({ quietOn: v })} />
        </div>
        {p.quietOn && (
          <div className="mt-3 flex items-center gap-2">
            <input aria-label="quiet from" type="time" value={p.quietFrom} onChange={(e) => set({ quietFrom: e.target.value })} className="h-10 rounded-[10px] bg-fog px-3 text-[14px] outline-none focus:ring-2 focus:ring-cobalt" />
            <span className="t-label text-grey">to</span>
            <input aria-label="quiet to" type="time" value={p.quietTo} onChange={(e) => set({ quietTo: e.target.value })} className="h-10 rounded-[10px] bg-fog px-3 text-[14px] outline-none focus:ring-2 focus:ring-cobalt" />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-b border-line py-4">
        <div>
          <p className="text-[14px]">email digest</p>
          <p className="t-label text-grey">what you missed, in one email</p>
        </div>
        <select aria-label="email digest" value={p.emailDigest} onChange={(e) => set({ emailDigest: e.target.value as NotificationPrefs["emailDigest"] })} className="t-label h-9 rounded-pill bg-fog px-3 text-ink outline-none">
          <option value="weekly">weekly</option>
          <option value="daily">daily</option>
          <option value="off">off</option>
        </select>
      </div>
      <Label className="mt-4">seals and badges show up once in the app, never as a push.</Label>
    </>
  );
}

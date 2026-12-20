"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { clsx } from "clsx";
import { proposeMeeting } from "../../../meeting-actions";
import { DURATIONS, MAX_OPTIONS, PROVIDER_ACCOUNT, type CalendarAccount, type CalendarConnection, type MeetingProvider } from "@/lib/meetings/types";
import { AvatarStack, Label } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";
import { fmt, useTimeZone, ZoneName } from "@/components/app/local-time";

const SUGGEST = ["weekly sync", "kickoff", "design review", "demo rehearsal", "user interviews"];
const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 08:00 … 22:00
const field = "h-12 w-full rounded-card bg-fog px-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt";
const DRAFT = "fundador_meeting_draft";
const SKIP = "fundador_calendar_skip";

type Person = { id: string; name: string; avatarUrl: string | null };
const WHERE: { id: MeetingProvider; label: string; hint: string }[] = [
  { id: "google_meet", label: "google meet", hint: "the meet link and the invite come from your google calendar" },
  { id: "teams", label: "microsoft teams", hint: "the teams link and the invite come from your outlook" },
  { id: "zoom", label: "zoom", hint: "a zoom link is made for you" },
  { id: "jitsi", label: "jitsi · free video call", hint: "no account needed. the link goes to everyone in the app and in the team chat" },
  { id: "link", label: "my own link", hint: "paste any https link" },
];

/** local yyyy-mm-dd + hh:mm in the browser's zone → UTC ISO */
const toIso = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString();

export function NewMeetingForm({ slug, team, connections, ready, notice }: {
  slug: string; team: Person[]; connections: CalendarConnection[]; ready: Record<string, boolean>; notice: string | null;
}) {
  const tz = useTimeZone();
  const [title, setTitle] = useState("weekly sync");
  const [note, setNote] = useState("");
  const [duration, setDuration] = useState<number>(30);
  const [days, setDays] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [provider, setProvider] = useState<MeetingProvider>(() => (connections.some((c) => c.account === "google") ? "google_meet" : connections.some((c) => c.account === "microsoft") ? "teams" : "jitsi"));
  const [link, setLink] = useState("");
  const [removed, setRemoved] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [now] = useState(() => Date.now());
  // first meeting someone proposes: ask them to connect their calendar before anything else
  const anyReady = (["google", "microsoft"] as const).some((a) => ready[a]);
  const [askConnect, setAskConnect] = useState(() => connections.length === 0 && anyReady);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- they already chose "not now" on this device
    if (localStorage.getItem(SKIP)) setAskConnect(false);
  }, []);

  // keep the draft when someone leaves to connect an account and comes back
  useEffect(() => {
    const raw = sessionStorage.getItem(DRAFT);
    if (!raw) return;
    sessionStorage.removeItem(DRAFT);
    try {
      const d = JSON.parse(raw);
      /* eslint-disable react-hooks/set-state-in-effect -- restoring a saved draft once on mount */
      setTitle(d.title); setNote(d.note); setDuration(d.duration); setDays(d.days); setTimes(d.times); setLink(d.link);
      if (d.provider) setProvider(d.provider);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch { /* ignore */ }
  }, []);

  const next14 = useMemo(() => {
    const out: string[] = [];
    const d = new Date();
    for (let i = 0; i < 14; i++) {
      const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
      out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`);
    }
    return out;
  }, []);

  const all = useMemo(() => days.flatMap((d) => times.map((t) => ({ key: `${d}T${t}`, iso: toIso(d, t) })))
    .filter((o) => new Date(o.iso).getTime() > now + 5 * 60_000)
    .sort((a, b) => a.iso.localeCompare(b.iso)), [days, times, now]);
  const options = all.filter((o) => !removed.includes(o.key));
  const tooMany = options.length > MAX_OPTIONS;
  const connected = (a?: CalendarAccount) => !!a && connections.some((c) => c.account === a);
  const needs = PROVIDER_ACCOUNT[provider];
  const blocked = !!needs && !connected(needs);

  const toggle = (list: string[], v: string, set: (x: string[]) => void) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v].sort());
  const connect = (a: CalendarAccount) => {
    sessionStorage.setItem(DRAFT, JSON.stringify({ title, note, duration, days, times, link, provider }));
    // full page load on purpose: the api route redirects to google / microsoft / zoom
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/api/calendar/connect/${a}?back=${encodeURIComponent(`/projects/${slug}/meetings/new`)}`;
  };

  const submit = () => start(async () => {
    setError(null);
    const res = await proposeMeeting({ slug, title, note, durationMin: duration, provider, link, options: options.map((o) => o.iso), tz });
    if (res && !res.ok) setError(res.error);
  });

  const chip = (on: boolean) => clsx("press t-small inline-flex h-10 items-center justify-center rounded-pill border px-4 tabular-nums transition-colors", on ? "border-cobalt bg-cobalt text-white" : "border-line bg-white hover:border-ink/30");
  const dayLabel = (d: string, i: number) => (i === 0 ? "today" : i === 1 ? "tomorrow" : fmt(`${d}T12:00:00`, "day", Intl.DateTimeFormat().resolvedOptions().timeZone));

  if (askConnect) return <ConnectFirst ready={ready} onConnect={connect} onSkip={() => { localStorage.setItem(SKIP, "1"); setProvider("jitsi"); setAskConnect(false); }} />;

  return (
    <div className="px-5 pb-12 lg:px-10">
      {notice && <p className="anim-rise t-small mb-4 rounded-card bg-mint-tint px-4 py-3 text-[#0d6b43]">{notice}</p>}
      <div className="flex items-center justify-between gap-3">
        <h1 className="t-title">new meeting</h1>
        <AvatarStack people={team} size={26} />
      </div>
      <p className="t-small mt-1 text-grey">everyone on {team.length === 1 ? "the team" : `the team (${team.length})`} picks what works. the time everyone can make is set on its own.</p>

      <Label className="mt-7">1 · what</Label>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={clsx(field, "mt-2")} aria-label="meeting name" />
      <div className="no-scrollbar -mx-5 mt-2 flex gap-1.5 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
        {SUGGEST.map((s) => <button key={s} type="button" onClick={() => setTitle(s)} className={clsx("t-label h-7 shrink-0 rounded-pill px-3", title === s ? "bg-cobalt-tint text-cobalt" : "bg-fog text-grey hover:text-ink")}>{s}</button>)}
      </div>

      <Label className="mt-7">2 · how long</Label>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {DURATIONS.map((d) => <button key={d} type="button" onClick={() => setDuration(d)} className={chip(duration === d)}>{d} min</button>)}
      </div>

      <div className="mt-7 flex items-baseline justify-between"><Label>3 · which days</Label><span className="t-label text-grey">pick one or more</span></div>
      <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:grid lg:grid-cols-7 lg:px-0">
        {next14.map((d, i) => {
          const on = days.includes(d);
          const [, , dd] = d.split("-");
          return (
            <button key={d} type="button" onClick={() => toggle(days, d, setDays)} aria-pressed={on}
              className={clsx("press flex h-[68px] w-[60px] shrink-0 flex-col items-center justify-center rounded-[14px] border transition-colors lg:w-auto", on ? "border-cobalt bg-cobalt text-white" : "border-line bg-white hover:border-ink/30")}>
              <span className={clsx("t-label", on ? "text-white/70" : "text-grey")}>{i < 2 ? dayLabel(d, i) : dayLabel(d, i).split(" ")[0]}</span>
              <span className="mt-0.5 text-[18px] font-medium tabular-nums">{Number(dd)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-7 flex items-baseline justify-between"><Label>4 · which times</Label><span className="t-label text-grey"><ZoneName /></span></div>
      <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-8">
        {[...new Set([...HOURS.map((h) => `${String(h).padStart(2, "0")}:00`), ...times])].sort().map((t) => (
          <button key={t} type="button" onClick={() => toggle(times, t, setTimes)} aria-pressed={times.includes(t)} className={chip(times.includes(t))}>{t}</button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input type="time" step={900} value={custom} onChange={(e) => setCustom(e.target.value)} className="h-10 rounded-pill bg-fog px-4 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" aria-label="another time" />
        <button type="button" disabled={!custom} onClick={() => { if (custom && !times.includes(custom)) setTimes([...times, custom].sort()); setCustom(""); }} className="t-small h-10 rounded-pill px-3 text-cobalt disabled:opacity-40">+ add time</button>
      </div>

      {options.length + removed.length > 0 && (
        <div className="mt-5 rounded-card bg-fog p-4">
          <div className="flex items-baseline justify-between">
            <p className="text-[14px] font-medium">{options.length === 1 ? "1 time · it's set right away" : `${options.length} times to vote on`}</p>
            <span className={clsx("t-label", tooMany ? "text-red" : "text-grey")}>max {MAX_OPTIONS}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {all.map((o) => {
              const off = removed.includes(o.key);
              return (
                <button key={o.key} type="button" onClick={() => toggle(removed, o.key, setRemoved)} title={off ? "add back" : "remove"}
                  className={clsx("t-label inline-flex h-7 items-center gap-1.5 rounded-pill px-2.5 tabular-nums", off ? "bg-white text-grey line-through" : "bg-white text-ink shadow-[0_1px_2px_rgba(11,11,13,.06)]")}>
                  {fmt(o.iso, "short", tz)} <span className="text-grey">{off ? "+" : "×"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Label className="mt-7">5 · where</Label>
      <div className="mt-2 space-y-2">
        {WHERE.map((w) => {
          const acc = PROVIDER_ACCOUNT[w.id];
          const on = provider === w.id;
          const conn = connections.find((c) => c.account === acc);
          const available = !acc || ready[acc];
          return (
            <div key={w.id} className={clsx("rounded-[12px] border transition-colors", on ? "border-cobalt bg-cobalt-tint/50" : "border-line", !available && "opacity-50")}>
              <button type="button" disabled={!available} onClick={() => setProvider(w.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className={clsx("grid size-5 shrink-0 place-items-center rounded-full border", on ? "border-cobalt bg-cobalt text-white" : "border-ink/25")}>{on && <IconCheck size={10} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium">{w.label}</span>
                  <span className="t-label block text-grey">{!available ? "coming soon" : acc && conn ? `connected${conn.email ? ` · ${conn.email}` : ""}` : w.hint}</span>
                </span>
                {acc && available && !conn && <span className="t-label text-cobalt">needs connecting</span>}
              </button>
              {on && acc && !conn && available && (
                <div className="flex items-center justify-between gap-3 border-t border-cobalt/15 px-4 py-3">
                  <p className="t-label text-grey">connect once and every meeting gets its {w.label} link by itself.</p>
                  <button type="button" onClick={() => connect(acc)} className="press t-small inline-flex h-9 shrink-0 items-center rounded-pill bg-ink px-4 font-medium text-white">connect {acc}</button>
                </div>
              )}
              {on && w.id === "link" && (
                <div className="border-t border-cobalt/15 px-4 py-3">
                  <input value={link} onChange={(e) => setLink(e.target.value)} type="url" placeholder="https://…" className="h-10 w-full rounded-[10px] bg-white px-3 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" aria-label="meeting link" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Label className="mt-7">note · optional</Label>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder="what we'll cover" className="mt-2 w-full resize-none rounded-card bg-fog p-4 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" />

      {error && <p className="t-small mt-4 text-center text-red">{error}</p>}
      <Button className="mt-6" disabled={pending || !options.length || tooMany || title.trim().length < 2 || blocked || (provider === "link" && !/^https:\/\//.test(link))} onClick={submit}>
        {pending ? "sending…" : !options.length ? "pick a day and a time" : tooMany ? `remove ${options.length - MAX_OPTIONS} time${options.length - MAX_OPTIONS > 1 ? "s" : ""}` : blocked ? `connect ${needs} or pick jitsi` : options.length === 1 ? "set it and invite the team" : `send ${options.length} times to the team`}
      </Button>
      <p className="t-label mt-3 text-center text-grey">everyone gets a notification. you can always set a time yourself.</p>
    </div>
  );
}

/** Step 0, the first time: connect the calendar so the call link and the invites go out by themselves. */
function ConnectFirst({ ready, onConnect, onSkip }: { ready: Record<string, boolean>; onConnect: (a: CalendarAccount) => void; onSkip: () => void }) {
  const ACC: { id: CalendarAccount; label: string; what: string }[] = [
    { id: "google", label: "google", what: "gmail · google calendar · meet links" },
    { id: "microsoft", label: "microsoft", what: "outlook · microsoft 365 · teams links" },
    { id: "zoom", label: "zoom", what: "zoom links (add google or microsoft too for the invites)" },
  ];
  return (
    <div className="anim-rise px-5 pb-12 lg:px-10">
      <p className="t-label text-cobalt">before your first meeting</p>
      <h1 className="t-title mt-1">connect your calendar</h1>
      <p className="t-small mt-2 max-w-[520px] text-grey">once the team picks a time, fundador creates the call link and sends the invite to everyone from your calendar. you do this once, it takes 10 seconds.</p>
      <ol className="mt-6 space-y-2">
        {["you propose a day and a few times", "everyone ticks what works", "the time everyone can make goes to each person's calendar, with the link"].map((t, i) => (
          <li key={t} className="flex items-center gap-3 text-[14px]"><span className="t-label grid size-6 place-items-center rounded-full bg-cobalt-tint text-cobalt">{i + 1}</span>{t}</li>
        ))}
      </ol>
      <div className="stagger mt-7 space-y-2">
        {ACC.filter((a) => ready[a.id]).map((a) => (
          <button key={a.id} type="button" onClick={() => onConnect(a.id)} className="group card-i flex w-full items-center gap-4 rounded-card border border-line bg-white p-4 text-left">
            <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">continue with {a.label}</span><span className="t-label block text-grey">{a.what}</span></span>
            <span className="nudge text-cobalt">→</span>
          </button>
        ))}
      </div>
      <p className="t-label mt-4 text-grey">we only add the meetings you set up in fundador. we never read your other events.</p>
      <button type="button" onClick={onSkip} className="t-small mt-6 w-full text-center text-grey hover:text-ink">don&apos;t want to connect? plan it on jitsi, a free video call</button>
      <p className="t-label mt-1 text-center text-grey">no account for anyone. the team gets the link in the app and in the project chat.</p>
    </div>
  );
}

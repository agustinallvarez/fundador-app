import Link from "next/link";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/app/top-bar";
import { Avatar, Label } from "@/components/ui/bits";
import { FundiMini } from "@/components/ui/fundi-mark";
import { firstName, recap as buildRecap, type Recap } from "@/lib/fundi/engine";
import { pad } from "@/lib/season";
import { loadEvent } from "../../data";

export const metadata = { title: "friday recap" };

// Friday recap (Figma 05.05): what shipped, what moved, the pulse. Shared with everyone.
export default async function RecapPage({ params }: PageProps<"/fundi/recap/[id]">) {
  const { id } = await params;
  const data = await loadEvent(id);
  if (!data || data.event.kind !== "recap") notFound();
  const { event, project } = data;
  const r: Recap = (event.payload?.recap as Recap | undefined) ?? buildRecap(project, data.week);
  const weeks = project.roadmap?.weeks ?? project.idea.season?.weeks ?? 12;
  const good = r.total ? r.done / r.total >= 0.75 : false;
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar dark back={`/fundi?team=${project.idea.slug}`} title="friday recap" />
      <div className="px-5 pb-8">
        <Label tone="mint">week {pad(r.week)} · closed</Label>
        <h1 className="t-title mt-1">{good ? "a good week." : r.done ? "a week that moved." : "a slow week."}</h1>
        <div className="mt-4 grid grid-cols-3 rounded-card bg-night2 p-4">
          <Stat value={`${r.done}/${r.total}`} label="tasks done" />
          <Stat value={`${r.onTimePct}%`} label="on time" tone="mint" />
          <Stat value={String(r.slipped)} label="slipped" tone={r.slipped ? "red" : undefined} />
        </div>
        <div className="mt-4 flex gap-1">
          {Array.from({ length: weeks }, (_, i) => <span key={i} className={`h-[3px] flex-1 rounded-full ${i < r.week ? "bg-mint" : "bg-white/10"}`} />)}
        </div>
        {!!r.shipped.length && (
          <>
            <p className="t-label mt-6 text-white/45">shipped</p>
            <ul className="mt-2 space-y-1.5">{r.shipped.map((s) => <li key={s} className="flex items-center gap-2 text-[14px]"><FundiMini size={14} /> {s}</li>)}</ul>
          </>
        )}
        <p className="t-label mt-6 text-white/45">team pulse</p>
        <div className="mt-2 flex justify-between">
          {r.pulse.map((p) => (
            <div key={p.person.id} className="flex flex-col items-center gap-1">
              <Avatar src={p.person.avatarUrl} name={p.person.name} size={36} />
              <span className={`t-label ${p.feeling === "heavy" ? "text-red" : "text-white/50"}`}>{p.feeling ?? "—"}</span>
              <span className="sr-only">{firstName(p.person)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-card bg-night2 p-4">
          <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> fundi · next week</p>
          <p className="t-small mt-1.5 text-white/90">{r.next}</p>
        </div>
        <Link href={`/projects/${project.idea.slug}/tasks`} className="mt-8 flex h-12 items-center justify-center rounded-pill bg-mint text-[15px] font-medium text-ink">see week {pad(r.week + 1)} plan</Link>
      </div>
    </div>
  );
}

function Stat({ value, label, tone }: { value: string; label: string; tone?: "mint" | "red" }) {
  return (
    <div>
      <p className={`text-[24px] font-medium tracking-tight ${tone === "mint" ? "text-mint" : tone === "red" ? "text-red" : ""}`}>{value}</p>
      <p className="t-label text-white/40">{label}</p>
    </div>
  );
}

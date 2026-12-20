import type { Idea, Profile } from "@/lib/types";
import { equityPct } from "@/lib/plans";
import { Avatar, Chip, Label, WeekBar } from "@/components/ui/bits";
import { FundiNote } from "@/components/ui/fundi-note";
import { ButtonLink } from "@/components/ui/button";

/** What a viewer can do with an idea: which spot fits them, what share they'd own. */
export function ideaFor(idea: Idea, viewer: Profile) {
  const open = idea.spots.filter((s) => !s.filledBy);
  const mySpot = open.find((s) => viewer.skills.includes(s.skill)) ?? open[0] ?? null;
  // equal parts across the whole team: everyone here now + every open spot (so the circles always add up to 100%)
  const pct = equityPct(idea.members.length + open.length);
  const member = idea.members.some((m) => m.user.id === viewer.id);
  return { open, mySpot, pct, member };
}

/** Outline rows "week 1–2 · brand + landing", from the grouped plan. */
function outline(idea: Idea) {
  const weeks = idea.season?.weeks ?? 12;
  return idea.plan.map((p, i) => {
    const end = (idea.plan[i + 1]?.week ?? weeks + 1) - 1;
    return { key: p.week, range: end > p.week ? `week ${p.week}–${end}` : `week ${p.week}`, title: p.title };
  });
}

/** Idea detail body. Mobile: the /discover/[slug] page. Desktop: the right panel of discover (Figma 11.01). */
export function IdeaPanel({ idea, viewer, size = "page" }: { idea: Idea; viewer: Profile; size?: "page" | "panel" }) {
  const { open, mySpot, pct } = ideaFor(idea, viewer);
  const big = size === "panel" ? 72 : 52;
  const role = (m: Idea["members"][number]) => (m.role === "idea" ? "idea" : m.skill === "development" ? "dev" : m.skill);
  return (
    <>
      {mySpot && <Chip tone="mint">open spot · {mySpot.skill}</Chip>}
      <h1 className={size === "panel" ? "t-display mt-3 lg:text-[48px]" : "t-display mt-3"}>{idea.title}</h1>
      <p className="t-body mt-2 text-grey">{idea.pitch}</p>

      <Label className="mt-8">owners · equal parts</Label>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-4">
        {idea.members.map((m) => (
          <div key={m.user.id} style={{ minWidth: big }}>
            <Avatar src={m.user.avatarUrl} name={m.user.name} size={big} />
            <p className="t-label mt-2 whitespace-nowrap leading-snug text-ink">{role(m)}<br />{pct}%</p>
          </div>
        ))}
        {open.map((s) => (
          <div key={s.id} style={{ minWidth: big }}>
            <span className="grid place-items-center rounded-full border border-dashed border-cobalt text-xl text-cobalt" style={{ width: big, height: big }}>+</span>
            <p className="t-label mt-2 whitespace-nowrap leading-snug text-cobalt">{s.skill}<br />{pct}%</p>
          </div>
        ))}
      </div>

      <Label className="mt-8">the plan · {idea.season?.weeks ?? 12} weeks</Label>
      <div className="mt-3"><WeekBar week={0} weeks={idea.season?.weeks ?? 12} /></div>
      <ul className="t-small mt-3 space-y-1.5 text-ink/80">
        {outline(idea).map((o) => <li key={o.key}>{o.range} · {o.title}</li>)}
      </ul>

      {mySpot && (
        <FundiNote className="mt-6">
          if you join, week 1 starts monday. 3 {mySpot.skill} tasks are ready for you, about {viewer.hours === "3-5" ? 4 : 6} hours.
        </FundiNote>
      )}
    </>
  );
}

/** The one action under an idea: join the fitting spot, open your project, or see similar. */
export function IdeaCta({ idea, viewer }: { idea: Idea; viewer: Profile }) {
  const { mySpot, pct, member } = ideaFor(idea, viewer);
  if (member) return <ButtonLink href={`/projects/${idea.slug}`} variant="secondary">open project</ButtonLink>;
  if (mySpot) return <ButtonLink href={`/discover/${idea.slug}/join?skill=${mySpot.skill}`} scroll={false}>join as {mySpot.skill} · {pct}%</ButtonLink>;
  return <ButtonLink href="/discover" variant="secondary">team is full · see similar ideas</ButtonLink>;
}

import Link from "next/link";
import { clsx } from "clsx";
import { db } from "@/lib/data";
import { hasPlan, VISIBLE_IDEAS_WITHOUT_PLAN } from "@/lib/plans";
import { SKILLS, type Skill } from "@/lib/types";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { IdeaCard } from "@/components/ui/idea-card";
import { ButtonLink } from "@/components/ui/button";
import { IdeaCta, IdeaPanel } from "@/components/app/idea-panel";
import { isNativeApp } from "@/lib/native";
import { Crossfade } from "@/components/app/route-transition";

export const metadata = { title: "discover" };

export default async function Discover({ searchParams }: PageProps<"/discover">) {
  const sp = await searchParams;
  const viewer = (await db.viewer())!;
  const skill = (SKILLS as readonly string[]).includes(String(sp.skill)) ? (sp.skill as Skill) : viewer.skills[0];
  const city = typeof sp.city === "string" ? sp.city : undefined;
  const ideas = await db.listIdeas({ skill, city });
  const locked = !hasPlan(viewer.plan);
  const native = await isNativeApp(); // no prices inside the store apps
  const visible = locked ? ideas.slice(0, VISIBLE_IDEAS_WITHOUT_PLAN) : ideas;
  const hidden = locked ? ideas.slice(VISIBLE_IDEAS_WITHOUT_PLAN) : [];
  // desktop: the selected idea opens in the right panel (?idea=slug), first one by default
  const selected = visible.find((i) => i.slug === sp.idea) ?? visible[0] ?? null;
  const q = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams({ ...(skill && { skill }), ...(city && { city }), ...patch } as Record<string, string>);
    Object.entries(patch).forEach(([k, v]) => !v && p.delete(k));
    return `/discover?${p}`;
  };

  return (
    <div className="px-5 pt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,488px)] lg:gap-8 lg:px-10 lg:pt-10">
    <div className="min-w-0">
      <div className="flex items-start justify-between">
        <div>
          <Label tone="cobalt">discover · {ideas[0]?.season?.name ?? "season i"}</Label>
          <h1 className="t-title mt-1">ideas for {skill}</h1>
        </div>
        <Link href="/profile" className="lg:hidden"><Avatar src={viewer.avatarUrl} name={viewer.name} size={34} /></Link>
      </div>

      <div className="no-scrollbar -mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5">
        {viewer.skills.concat(SKILLS.filter((s) => !viewer.skills.includes(s))).slice(0, 5).map((s) => (
          <Link key={s} href={q({ skill: s })} scroll={false} className="press rounded-pill"><Chip tone={s === skill ? "cobalt" : "neutral"} className={s === skill ? "" : "hover:bg-[#e8e8eb] hover:text-ink"}>{s}{s === skill && " ✓"}</Chip></Link>
        ))}
        <span className="mx-1 w-px shrink-0 bg-line" />
        {[["any city", undefined], ["lisbon", "lisbon"], ["porto", "porto"], ["remote ok", "remote"]].map(([l, v]) => (
          <Link key={l} href={q({ city: v })} scroll={false} className="press rounded-pill"><Chip tone={city === v ? "cobalt" : "neutral"} className={city === v ? "" : "hover:bg-[#e8e8eb] hover:text-ink"}>{l}</Chip></Link>
        ))}
      </div>

      {locked && (
        <p className="t-label mt-4 inline-flex rounded-pill bg-cobalt-tint px-2.5 py-1 text-cobalt">
          {Math.min(VISIBLE_IDEAS_WITHOUT_PLAN, ideas.length)} of {ideas.length} · pick a plan to see all
        </p>
      )}

      <div className="stagger mt-4 grid gap-3 lg:mt-5 lg:gap-4">
        {visible.map((idea) => {
          const on = idea.slug === selected?.slug;
          return <IdeaCard key={idea.id} idea={idea} highlight={on} cta={on ? "join" : "view"} desktopHref={q({ idea: idea.slug })} />;
        })}
        {visible.length === 0 && (
          <div className="anim-rise flex flex-col items-center rounded-card border border-dashed border-ink/15 px-6 py-14 text-center">
            <span aria-hidden className="relative mb-7 grid size-20 place-items-center rounded-full border border-dashed border-cobalt/50">
              <span className="size-10 rounded-full border border-cobalt/40" />
              <span className="absolute -right-0.5 top-2 size-2.5 rounded-full bg-mint" />
            </span>
            <p className="t-h2">no team is looking for {skill} yet.</p>
            <p className="t-small mt-2 max-w-[320px] text-grey">new ideas land here as soon as they&apos;re posted. try another skill or city, or be the first: post your idea and fundi finds your team.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/post" size="sm" className="h-10 px-5">post your idea</ButtonLink>
              {SKILLS.filter((s) => s !== skill).slice(0, 2).map((s) => (
                <ButtonLink key={s} href={q({ skill: s })} variant="secondary" size="sm" className="h-10 px-5">see {s}</ButtonLink>
              ))}
            </div>
          </div>
        )}
      </div>

      {hidden.length > 0 && (
        <div className="relative mt-3">
          <div className="grid gap-3 lg:gap-4">
            {hidden.slice(0, 2).map((idea) => <IdeaCard key={idea.id} idea={idea} blurred />)}
          </div>
          <div className={clsx("absolute inset-x-0 top-6 mx-auto max-w-[400px] rounded-card border border-line bg-white p-4 shadow-[0_20px_50px_-20px_rgba(11,11,13,.25)]")}>
            <p className="flex items-center gap-2 text-[15px] font-medium"><span className="size-2 rounded-full bg-cobalt" />{hidden.length} more ideas need {skill}</p>
            <p className="t-small mt-1 text-grey">{native ? "see every idea and join one with a membership." : "see every idea and join one with builder. 7 days free."}</p>
            <ButtonLink href="/plans?for=discover" className="mt-3 h-11">{native ? "see all ideas" : "unlock with builder · $9"}</ButtonLink>
          </div>
        </div>
      )}
    </div>

      {selected && (
        <aside className="hidden lg:block">
          <div className="sticky top-10 flex max-h-[calc(100dvh-80px)] flex-col overflow-hidden rounded-card border border-line bg-white shadow-[0_1px_2px_rgba(11,11,13,.04),0_24px_60px_-40px_rgba(11,11,13,.35)]">
            <Crossfade k={selected.slug}>
              <div className="max-h-[calc(100dvh-80px-112px)] min-h-0 overflow-y-auto p-7">
                <IdeaPanel idea={selected} viewer={viewer} size="panel" />
              </div>
            </Crossfade>
            <div className="border-t border-line bg-white/90 p-5 px-7 backdrop-blur"><IdeaCta idea={selected} viewer={viewer} /></div>
          </div>
        </aside>
      )}
    </div>
  );
}
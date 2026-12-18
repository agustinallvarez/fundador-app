import Link from "next/link";
import { clsx } from "clsx";
import { db } from "@/lib/data";
import { hasPlan, VISIBLE_IDEAS_WITHOUT_PLAN } from "@/lib/plans";
import { SKILLS, type Skill } from "@/lib/types";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { IdeaCard } from "@/components/ui/idea-card";
import { ButtonLink } from "@/components/ui/button";
import { isNativeApp } from "@/lib/native";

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
  const q = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams({ ...(skill && { skill }), ...(city && { city }), ...patch } as Record<string, string>);
    Object.entries(patch).forEach(([k, v]) => !v && p.delete(k));
    return `/discover?${p}`;
  };

  return (
    <div className="px-5 pt-6 lg:px-10 lg:pt-10">
      <div className="flex items-start justify-between">
        <div>
          <Label tone="cobalt">discover · {ideas[0]?.season?.name ?? "season i"}</Label>
          <h1 className="t-title mt-1">ideas for {skill}</h1>
        </div>
        <Link href="/profile" className="lg:hidden"><Avatar src={viewer.avatarUrl} name={viewer.name} size={34} /></Link>
      </div>

      <div className="no-scrollbar -mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5">
        {viewer.skills.concat(SKILLS.filter((s) => !viewer.skills.includes(s))).slice(0, 5).map((s) => (
          <Link key={s} href={q({ skill: s })}><Chip tone={s === skill ? "cobalt" : "neutral"}>{s}{s === skill && " ✓"}</Chip></Link>
        ))}
        <span className="mx-1 w-px shrink-0 bg-line" />
        {[["any city", undefined], ["lisbon", "lisbon"], ["porto", "porto"], ["remote ok", "remote"]].map(([l, v]) => (
          <Link key={l} href={q({ city: v })}><Chip tone={city === v ? "cobalt" : "neutral"}>{l}</Chip></Link>
        ))}
      </div>

      {locked && (
        <p className="t-label mt-4 inline-flex rounded-pill bg-cobalt-tint px-2.5 py-1 text-cobalt">
          {Math.min(VISIBLE_IDEAS_WITHOUT_PLAN, ideas.length)} of {ideas.length} · pick a plan to see all
        </p>
      )}

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {visible.map((idea, i) => <IdeaCard key={idea.id} idea={idea} highlight={i === 0} cta={i === 0 ? "join" : "view"} />)}
        {visible.length === 0 && (
          <div className="rounded-card border border-dashed border-line p-8 text-center lg:col-span-2">
            <p className="t-h2">no open {skill} spots here yet.</p>
            <p className="t-small mt-1 text-grey">try another city, or post your own idea.</p>
          </div>
        )}
      </div>

      {hidden.length > 0 && (
        <div className="relative mt-3">
          <div className="grid gap-3 lg:grid-cols-2">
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
  );
}

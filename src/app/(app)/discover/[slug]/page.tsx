import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { equityPct } from "@/lib/plans";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { FundiNote } from "@/components/ui/fundi-note";
import { ButtonLink } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";

export default async function IdeaDetail({ params }: PageProps<"/discover/[slug]">) {
  const { slug } = await params;
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea) notFound();
  const open = idea.spots.filter((s) => !s.filledBy);
  const mySpot = open.find((s) => viewer!.skills.includes(s.skill)) ?? open[0];
  const owners = idea.members.length + (mySpot ? 1 : 0);
  const pct = equityPct(owners);
  const member = idea.members.some((m) => m.user.id === viewer!.id);

  return (
    <div className="pb-28">
      <TopBar back="/discover" />
      <div className="px-5 lg:px-10">
        {mySpot && <Chip tone="mint">open spot · {mySpot.skill}</Chip>}
        <h1 className="t-display mt-3">{idea.title}</h1>
        <p className="t-body mt-2 text-grey">{idea.pitch}</p>

        <Label className="mt-8">owners · equal parts</Label>
        <div className="mt-3 flex flex-wrap gap-4">
          {idea.members.map((m) => (
            <div key={m.user.id} className="w-[64px]">
              <Avatar src={m.user.avatarUrl} name={m.user.name} size={52} />
              <p className="t-small mt-1.5">{m.role === "idea" ? "idea" : m.skill === "development" ? "dev" : m.skill}</p>
              <p className="t-label text-grey">{pct}%</p>
            </div>
          ))}
          {open.map((s) => (
            <div key={s.id} className="w-[64px]">
              <span className="grid size-[52px] place-items-center rounded-full border border-dashed border-cobalt text-xl text-cobalt">+</span>
              <p className="t-small mt-1.5 text-cobalt">{s.skill}</p>
              <p className="t-label text-grey">{pct}%</p>
            </div>
          ))}
        </div>

        <Label className="mt-8">the plan · 8 weeks</Label>
        <div className="mt-3 flex gap-1">{Array.from({ length: 8 }).map((_, i) => <span key={i} className="h-[3px] flex-1 rounded-full bg-line" />)}</div>
        <ul className="t-small mt-3 space-y-1.5 text-ink/80">
          <li>week 1–2 · brand + landing</li>
          <li>week 3–6 · first 10 customers</li>
          <li>week 7–8 · demo day</li>
        </ul>

        {mySpot && (
          <FundiNote className="mt-6">
            if you join, week 1 starts monday. 3 {mySpot.skill} tasks are ready for you, about {viewer!.hours === "3-5" ? 4 : 6} hours.
          </FundiNote>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-[60px] z-30 bg-gradient-to-t from-white via-white to-white/0 px-5 pb-4 pt-6 lg:bottom-0 lg:left-[232px]">
        <div className="mx-auto max-w-[440px]">
          {member ? (
            <ButtonLink href={`/projects/${idea.slug}`} variant="secondary">open project</ButtonLink>
          ) : mySpot ? (
            <ButtonLink href={`/discover/${idea.slug}/join?skill=${mySpot.skill}`} scroll={false}>join as {mySpot.skill} · {pct}%</ButtonLink>
          ) : (
            <ButtonLink href="/discover" variant="secondary">team is full · see similar ideas</ButtonLink>
          )}
        </div>
      </div>
    </div>
  );
}

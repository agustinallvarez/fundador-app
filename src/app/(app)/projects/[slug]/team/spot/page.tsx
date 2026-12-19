import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Label, SpotDots } from "@/components/ui/bits";
import { FundiNote } from "@/components/ui/fundi-note";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";
import { InviteFits } from "./invite-fits";

// Figma 14.04 · spot reopened: back in discover with one open spot; fundi suggests 3 people who fit.
export default async function SpotReopened({ params }: PageProps<"/projects/[slug]/team/spot">) {
  const { slug } = await params;
  const { idea, leader } = await loadProject(slug);
  if (!leader) redirect(`/projects/${slug}/team`);
  const open = idea.spots.filter((s) => !s.filledBy);
  if (!open.length) redirect(`/projects/${slug}/team/full`);
  const fits = await db.fitSuggestions(idea.id);
  const skill = open[0].skill;
  return (
    <div>
      <TopBar back={`/projects/${slug}/team`} />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">{idea.title} · spot open</Label>
        <h1 className="t-title mt-1">{skill} spot is open{open.length > 1 ? `, plus ${open.length - 1} more` : " again"}.</h1>
        <p className="t-small mt-2 text-grey">{idea.title} is in discover. people who fit get notified first.</p>
        <div className="mt-4"><SpotDots spots={idea.spots} /></div>
        {fits.length > 0 && (
          <FundiNote label={`${fits.length} people who fit`} className="mt-5" action={<InviteFits slug={slug} ids={fits.map((f) => f.user.id)} />}>
            <p>they have {skill} skills and the hours you need.</p>
            <ul className="mt-2 space-y-1">
              {fits.map((f) => <li key={f.user.id} className="t-label text-white/80"><span className="text-mint">●</span> {f.user.name} · {f.skill} · {f.city} · {f.fitPct}% fit</li>)}
            </ul>
          </FundiNote>
        )}
      </div>
    </div>
  );
}

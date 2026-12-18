import { Label, WeekBar } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";

// Figma 15.04 · next season: same team, same parts. fundi turns what's left into a new 12-week plan.
export default async function NextSeason({ params }: PageProps<"/projects/[slug]/next/season">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  return (
    <div>
      <TopBar back={`/projects/${slug}/next`} />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">{idea.title} · keep building</Label>
        <h1 className="t-title mt-1">the next season opens next.</h1>
        <p className="t-small mt-2 text-grey">same team, same parts. fundi turned what&apos;s left into a new plan.</p>
        <div className="mt-5"><WeekBar week={0} weeks={12} /></div>
        <Label className="mt-2">12 weeks · demo day at week 16</Label>
        <FundiNote label="new plan" className="mt-5">
          <p>next 12 weeks: from what you shipped to the first paying customers.</p>
          <ul className="t-label mt-2 space-y-1 text-white/80">
            <li><span className="text-mint">●</span> weeks 1–2 · fix what demo day showed</li>
            <li><span className="text-mint">●</span> weeks 3–8 · grow to the next milestone</li>
            <li><span className="text-mint">●</span> weeks 9–12 · first paying customers</li>
          </ul>
        </FundiNote>
        <ButtonLink href={`/projects/${slug}`} className="mt-8">see the plan</ButtonLink>
      </div>
    </div>
  );
}

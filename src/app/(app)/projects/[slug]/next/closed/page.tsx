import { db } from "@/lib/data";
import { pad } from "@/lib/season";
import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";

// Figma 15.06 · didn't make it: no blame. what you shipped still counts on your profile.
export default async function Closed({ params }: PageProps<"/projects/[slug]/next/closed">) {
  const { slug } = await params;
  const { idea, viewer, week } = await loadProject(slug);
  const w = await db.wrapped(idea.id);
  const skill = viewer.skills[0] ?? "your";
  return (
    <div>
      <TopBar back="/projects" />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">{idea.title} · {w.reachedDemoDay ? "archived" : "closed by the team"}</Label>
        <h1 className="t-title mt-1">{w.reachedDemoDay ? `${idea.title} is a case now.` : `${idea.title} stopped at week ${pad(week)}.`}</h1>
        <p className="t-small mt-2 text-grey">that&apos;s ok. here is what the {idea.members.length} of you built, and it stays on your profiles.</p>
        <div className="mt-5 rounded-card border border-line p-4">
          <div className="grid grid-cols-3">
            {[[`${w.weeksDone}/${w.weeks}`, "weeks"], [String(w.tasksDone), "tasks done"], [String(w.seals), "seals"]].map(([v, l]) => (
              <div key={l}><p className="text-[24px] font-medium tracking-tight">{v}</p><Label>{l}</Label></div>
            ))}
          </div>
          <Label className="mt-3">{idea.title} · {idea.pitch}</Label>
        </div>
        <FundiNote label="next" className="mt-5" action={<ButtonLink href={`/discover?skill=${viewer.skills[0] ?? ""}`} variant="mint" size="sm" className="w-full">see them</ButtonLink>}>
          you have {skill} skills and {viewer.hours ?? "some"} h a week. ideas in the next season need exactly that.
        </FundiNote>
        <ButtonLink href="/discover" variant="secondary" className="mt-8">back to discover</ButtonLink>
      </div>
    </div>
  );
}

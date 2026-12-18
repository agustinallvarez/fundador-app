import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { demoDayPassed } from "@/lib/season";
import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { Phi } from "@/components/ui/phi";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../data";

// Figma 15.01 · season wrapped: the night after demo day. numbers, the seal, one question.
export default async function Wrapped({ params }: PageProps<"/projects/[slug]/next">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  if (idea.status === "archived") redirect(`/projects/${slug}/next/closed`);
  if (!demoDayPassed(idea.season)) redirect(`/projects/${slug}/season`);
  const [w, vote] = await Promise.all([db.wrapped(idea.id), db.nextVote(idea.id)]);
  if (vote?.result === "passed") redirect(`/projects/${slug}/next/${vote.choice === "keep" ? "season" : vote.choice === "outside" ? "export" : "closed"}`);
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar back={`/projects/${slug}`} dark />
      <div className="flex min-h-[calc(100dvh-56px)] flex-col px-5 pb-[100px] lg:px-10 lg:pb-10">
        <div className="grid place-items-center pt-4"><Phi size={220} dots={1100} /></div>
        <Label tone="mint" className="mt-6">{idea.season?.name} · wrapped</Label>
        <h1 className="t-title mt-1">{idea.title} made it to demo day.</h1>
        <div className="mt-6 grid grid-cols-3">
          {[[`${w.weeksDone}/${w.weeks}`, "weeks"], [String(w.tasksDone), "tasks done"], [String(idea.members.length), "owners"]].map(([v, l]) => (
            <div key={l}><p className="text-[28px] font-medium tracking-tight">{v}</p><Label tone="white">{l}</Label></div>
          ))}
        </div>
        <div className="mt-6 rounded-card bg-night2 p-4">
          <p className="text-[14px]">seal unlocked · demo day</p>
          <Label tone="white">on all {idea.members.length} profiles</Label>
        </div>
        <div className="mt-auto pt-8">
          <ButtonLink href={vote ? `/projects/${slug}/next/vote` : `/projects/${slug}/next/propose`} variant="mint">
            {vote ? "see the team vote" : `what's next for ${idea.title}?`}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

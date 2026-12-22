import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { demoDayPassed } from "@/lib/season";
import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { Phi } from "@/components/ui/phi";
import { TopBar } from "@/components/app/top-bar";
import { T } from "@/components/app/route-transition";
import { loadProject } from "../data";

// Figma 12.01 · season wrapped. the experience ends here: the project is ready for market
// and the team keeps building it outside fundador. no vote, no split changes.
export default async function Wrapped({ params }: PageProps<"/projects/[slug]/next">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  if (idea.status === "archived" && !demoDayPassed(idea.season)) redirect(`/projects/${slug}/next/closed`);
  if (!demoDayPassed(idea.season)) redirect(`/projects/${slug}/season`);
  const w = await db.wrapped(idea.id);
  const owners = idea.members.length;
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar back={`/projects/${slug}`} dark />
      <div className="mx-auto flex min-h-[calc(100dvh-56px)] max-w-[560px] flex-col px-5 pb-[100px] lg:px-10 lg:pb-10">
        <div className="anim-rise grid place-items-center pt-4"><Phi size={220} dots={1100} /></div>
        <Label tone="mint" className="mt-6">{idea.season?.name} · wrapped</Label>
        <h1 className="t-title mt-1">{idea.title} made it to demo day.</h1>
        <div className="stagger mt-6 grid grid-cols-3">
          {[[`${w.weeksDone}/${w.weeks}`, "weeks"], [String(w.tasksDone), "tasks done"], [String(owners), "owners"]].map(([v, l]) => (
            <div key={l}><p className="text-[28px] font-medium tracking-tight">{v}</p><Label tone="white">{l}</Label></div>
          ))}
        </div>
        <div className="mt-6 rounded-card bg-night2 p-4">
          <p className="text-[14px]">seal unlocked · demo day</p>
          <Label tone="white">on all {owners} profiles</Label>
        </div>
        <div className="mt-3 rounded-card border border-white/10 bg-transparent p-4">
          <Label tone="mint">ready for market</Label>
          <p className="mt-1 text-[14px]">the season ends here. {idea.title} is yours to launch.</p>
          <p className="t-small mt-1 text-white/60">
            keep building it together outside fundador, in equal parts like you started. take the plan, the tasks and the chat with you.
          </p>
        </div>
        <Link href="/plans?for=studio" transitionTypes={T.forward} className="press mt-3 block rounded-card border border-mint/40 p-4">
          <Label tone="mint">studio · unlocked</Label>
          <p className="mt-1 text-[14px]">you finished a project, so studio is open to you.</p>
          <p className="t-small mt-1 text-white/60">2 mentorships a month for your next idea, unlimited ideas and fundi pm on every team. →</p>
        </Link>
        <div className="mt-auto grid gap-2 pt-8">
          <ButtonLink href="/profile/seals" variant="mint">your seals are on your profile</ButtonLink>
          <Link href={`/projects/${slug}/next/export`} transitionTypes={T.forward} className="press t-small py-3 text-center text-white/70 hover:text-white">
            take {idea.title} with you →
          </Link>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { db } from "@/lib/data";
import { AvatarStack, Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { Phi } from "@/components/ui/phi";
import { TopBar } from "@/components/app/top-bar";
import { NoSeason } from "../../no-season";
import { loadProject } from "../../data";

// Figma 06.04 · demo day live: teams, mentors and first users watch. next team gets a heads-up.
export default async function Live({ params }: PageProps<"/projects/[slug]/demo-day/live">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  if (!idea.season) return <NoSeason slug={slug} />;
  const demo = await db.demoDay(idea.id);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const booked = demo.slots.filter((s) => s.ideaId);
  const onStage = booked.find((s) => nowMin >= toMin(s.time) && nowMin < toMin(s.time) + demo.slotMinutes) ?? booked[0];
  const minsToMine = demo.mySlot ? toMin(demo.mySlot) - nowMin : null;
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar back={`/projects/${slug}/season`} title="" dark right={<span className="t-label pr-3 text-white/60">{demo.watching} watching</span>} />
      <div className="px-5 pb-10 lg:px-10">
        <span className="t-label inline-flex items-center gap-1.5 rounded-pill bg-red-tint px-2.5 py-1 text-red">● live · demo day</span>
        <div className="mt-4 overflow-hidden rounded-card bg-night2">
          <div className="grid h-[220px] place-items-center"><Phi size={200} dots={900} /></div>
          <div className="p-4">
            <p className="t-h2">{onStage?.ideaTitle ?? "starting soon"}</p>
            <Label tone="white">{onStage ? `on stage · ${onStage.time}` : `first demo at ${demo.slots[0].time}`}</Label>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <AvatarStack people={idea.members.map((m) => m.user).slice(0, 3)} />
          <span className="t-small text-white/70">{idea.members.length} people from {idea.title} watching</span>
        </div>
        {demo.mySlot && (
          <div className="mt-5 rounded-card border border-cobalt bg-[#10133a] p-4">
            <Label tone="cobalt">up next · {demo.mySlot}</Label>
            <p className="t-h2 mt-1">{minsToMine !== null && minsToMine > 0 ? `${idea.title}. you're on in ${minsToMine} minutes.` : `${idea.title} is on stage.`}</p>
            <Label tone="mint" className="mt-2">camera and screen check passed</Label>
          </div>
        )}
        <div className="mt-8 space-y-2">
          <ButtonLink href={`/projects/${slug}/demo-day/seal`} variant="mint">join the stage</ButtonLink>
          <Link href={`/projects/${slug}/season`} className="t-small block text-center text-white/60">back to the season</Link>
        </div>
      </div>
    </div>
  );
}

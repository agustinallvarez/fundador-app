import { db } from "@/lib/data";
import { TopBar } from "@/components/app/top-bar";
import { Label } from "@/components/ui/bits";
import { NoSeason } from "../no-season";
import { loadProject } from "../data";
import { SlotPicker } from "./slot-picker";

// Figma 06.02 · book your slot: 5 minutes each, one slot per team, changeable until week 14.
export default async function BookSlot({ params }: PageProps<"/projects/[slug]/demo-day">) {
  const { slug } = await params;
  const { idea, week } = await loadProject(slug);
  if (!idea.season) return <NoSeason slug={slug} />;
  const demo = await db.demoDay(idea.id);
  const locked = week > demo.changeableUntilWeek;
  return (
    <div>
      <TopBar back={`/projects/${slug}/season`} title="book your slot" close />
      <div className="px-5 pb-10 lg:px-10">
        <h1 className="t-title">demo day</h1>
        <Label className="mt-1">week {demo.week} · {demo.tz} time · {demo.slotMinutes} minutes each</Label>
        <SlotPicker slug={slug} ideaId={idea.id} slots={demo.slots} mine={demo.mySlot} locked={locked} />
      </div>
    </div>
  );
}

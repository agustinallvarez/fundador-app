import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/data";
import { REMOVE_REASONS } from "@/lib/projects/types";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../../data";
import { removeMember } from "../../../../actions";

// Figma 14.03 · remove someone: needs a reason. they keep what they vested by week, the rest is split again.
export default async function Remove({ params }: PageProps<"/projects/[slug]/team/remove/[userId]">) {
  const { slug, userId } = await params;
  const { idea, leader } = await loadProject(slug);
  if (!leader) redirect(`/projects/${slug}/team`);
  const m = idea.members.find((x) => x.user.id === userId && x.role !== "idea");
  if (!m) notFound();
  const p = await db.removePreview(idea.id, userId);
  const first = m.user.name.split(" ")[0];
  return (
    <div>
      <TopBar back={`/projects/${slug}/team`} title={`team · ${idea.title}`} close />
      <form action={removeMember} className="px-5 pb-10 lg:px-10">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="userId" value={userId} />
        <h1 className="t-h2">remove {first} from {idea.title}?</h1>
        <Label className="mt-4">why</Label>
        <div className="mt-2 space-y-2">
          {Object.entries(REMOVE_REASONS).map(([k, v], i) => (
            <label key={k} className="block cursor-pointer">
              <input type="radio" name="reason" value={k} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-pill border border-transparent bg-fog px-4 py-2.5 text-[14px] peer-checked:border-cobalt peer-checked:bg-cobalt-tint peer-checked:text-cobalt">{v}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 rounded-card bg-fog p-4">
          <Label>what happens</Label>
          <p className="t-small mt-1">{first} keeps {p.vestedPct}% ({p.vestedWeeks ? `vested weeks 1–${p.vestedWeeks} of 12` : "no weeks vested yet"}). the rest is split equally again: {p.eachAfter}% each for the {p.ownersAfter} of you. the spot reopens.</p>
        </div>
        <button type="submit" className="mt-5 h-12 w-full rounded-pill border border-line text-[15px] font-medium text-red">remove and reopen the spot</button>
        <p className="t-label mt-3 text-center text-grey">{first} gets a kind note from fundi, not your reason.</p>
      </form>
    </div>
  );
}

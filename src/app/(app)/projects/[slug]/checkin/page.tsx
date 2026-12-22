import { pad } from "@/lib/season";
import { sendCheckin } from "@/app/actions";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { Button } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";
import { loadProject } from "../data";

// Figma 04.05 · two minutes, every friday.
export default async function Checkin({ params }: PageProps<"/projects/[slug]/checkin">) {
  const { slug } = await params;
  const { idea, viewer, week, tasks } = await loadProject(slug);
  const mine = tasks.filter((t) => t.week === week && t.owner?.id === viewer.id);
  return (
    <div className="lg:max-w-[720px] lg:pt-6">
      <TopBar back={`/projects/${slug}`} title="friday check-in" close />
      <form action={sendCheckin} className="px-5 pb-10 lg:px-10">
        <input type="hidden" name="ideaId" value={idea.id} />
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="week" value={week} />
        <Label tone="cobalt">week {pad(week)} · 2 minutes</Label>
        <h1 className="t-title mt-1">how did the week go?</h1>
        <p className="t-small mt-2 text-grey">every friday each person tells fundi what got done and what&apos;s stuck. fundi moves unfinished tasks, helps with what&apos;s blocked and plans monday. on friday the team gets a short recap of the week.</p>

        <Label className="mt-6">done this week</Label>
        {mine.map((t) => (
          <div key={t.id} className="flex items-center gap-3 border-b border-line py-2.5">
            <span className={`grid size-5 place-items-center rounded-full border ${t.status === "done" ? "border-cobalt bg-cobalt text-white" : "border-ink/25"}`}>{t.status === "done" && <IconCheck size={10} />}</span>
            <div><p className="text-[14px]">{t.title}</p>{t.status !== "done" && <p className="t-label text-grey">moving to next week</p>}</div>
          </div>
        ))}
        {!mine.length && <p className="t-small py-3 text-grey">no tasks on you this week.</p>}

        <Label className="mt-6">anything stuck?</Label>
        <textarea name="stuck" rows={3} placeholder="waiting on real farm photos from tomás" className="mt-2 w-full resize-none rounded-card bg-fog p-4 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" />

        <Label className="mt-6">how did it feel?</Label>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {["heavy", "ok", "good", "great"].map((f) => (
            <label key={f} className="cursor-pointer">
              <input type="radio" name="feeling" value={f} defaultChecked={f === "good"} className="peer sr-only" />
              <span className="block rounded-[12px] border border-line py-3 text-center text-[13px] peer-checked:border-cobalt peer-checked:bg-cobalt-tint peer-checked:text-cobalt">{f}</span>
            </label>
          ))}
        </div>
        <Button type="submit" className="mt-8">send check-in</Button>
      </form>
    </div>
  );
}

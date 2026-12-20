import { redirect } from "next/navigation";
import { inWeeks, MAX_PAUSE_DAYS, pad } from "@/lib/season";
import { Label } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../data";
import { pauseOrClose } from "../../actions";

// Figma 14.06 · pause up to 2 weeks (the season clock stops for you) or close with a short note.
export default async function PauseOrClose({ params, searchParams }: PageProps<"/projects/[slug]/pause">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea, week, leader } = await loadProject(slug);
  if (!leader) redirect(`/projects/${slug}`);
  const left = MAX_PAUSE_DAYS - (idea.pausedDays ?? 0);
  const options = [
    { v: "pause1", title: "pause 1 week", body: `season clock stops for ${idea.title}. back on ${inWeeks(1)}.`, ok: left >= 7 },
    { v: "pause2", title: "pause 2 weeks", body: "the longest pause. demo day slot moves to the next one if you need it.", ok: left >= 14 },
    { v: "close", title: "close the project", body: `${idea.title} ends. everyone keeps their seals and what they built on their profile.`, ok: true, danger: true },
  ];
  const first = options.find((o) => o.ok)!.v;
  return (
    <div>
      <TopBar back={`/projects/${slug}`} />
      <form action={pauseOrClose} className="px-5 pb-10 lg:px-10">
        <input type="hidden" name="slug" value={slug} />
        <Label tone="cobalt">project · week {pad(week)}</Label>
        <h1 className="t-title mt-1">pause or close {idea.title}</h1>
        <p className="t-small mt-2 text-grey">your team sees this and fundi adjusts the plan. nothing is deleted.</p>
        {sp.error === "limit" && <p className="t-small mt-3 text-red">you&apos;ve used your pause for this season.</p>}
        <div className="mt-5 space-y-2">
          {options.map((o) => (
            <label key={o.v} className={o.ok ? "block cursor-pointer" : "pointer-events-none block opacity-40"}>
              <input type="radio" name="action" value={o.v} defaultChecked={o.v === first} disabled={!o.ok} className="peer sr-only" />
              <span className="block rounded-card border border-line p-4 peer-checked:border-cobalt peer-checked:bg-cobalt-tint/40">
                <span className={`block text-[14px] font-medium ${o.danger ? "text-red" : ""}`}>{o.title}</span>
                <span className="t-small mt-0.5 block text-grey">{o.body}</span>
              </span>
            </label>
          ))}
        </div>
        <Label className="mt-6">note to the team</Label>
        <textarea name="note" rows={2} maxLength={280} placeholder="leo's exams this week, we come back fresh." className="mt-2 w-full resize-none rounded-card bg-fog p-4 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" />
        <Button type="submit" className="mt-6">confirm</Button>
        <p className="t-label mt-3 text-center text-grey">{Math.floor(left / 7)} of 2 pause weeks left this season</p>
      </form>
    </div>
  );
}

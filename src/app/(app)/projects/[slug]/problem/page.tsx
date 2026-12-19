import Link from "next/link";
import { TEAM_PROBLEMS } from "@/lib/projects/types";
import { Label } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../data";
import { reportTeamProblem } from "../../actions";

// Figma 16.05 · problem in my team: private to fundi first; if it's serious it goes to our team.
export default async function Problem({ params, searchParams }: PageProps<"/projects/[slug]/problem">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea } = await loadProject(slug);
  if (sp.sent) {
    return (
      <div>
        <TopBar back={`/projects/${slug}`} close />
        <div className="px-5 pb-10 lg:px-10">
          <Label tone="cobalt">team · private to you</Label>
          <h1 className="t-title mt-1">thanks for telling me.</h1>
          <FundiNote className="mt-5" action={<div className="grid grid-cols-2 gap-2"><Link href="/fundi" className="grid h-10 place-items-center rounded-pill bg-mint text-[13px] font-medium text-ink">yes, do that</Link><Link href={`/report?idea=${idea.id}`} className="grid h-10 place-items-center rounded-pill bg-night2 text-[13px]">talk to a person</Link></div>}>
            {sp.sent === "not_doing_part"
              ? "want me to rebalance their tasks and ask privately how their week looks? if it keeps happening, the leader can step in."
              : sp.sent === "direction"
                ? "i'll put the two options side by side in monday's plan so the team can pick one in the check-in."
                : "i'll remind everyone how we talk here. if it happens again, a person on our team will look at it."}
          </FundiNote>
        </div>
      </div>
    );
  }
  return (
    <div>
      <TopBar back={`/projects/${slug}`} />
      <form action={reportTeamProblem} className="px-5 pb-10 lg:px-10">
        <input type="hidden" name="slug" value={slug} />
        <Label tone="cobalt">team · private to you</Label>
        <h1 className="t-title mt-1">something&apos;s off in {idea.title}?</h1>
        <p className="t-small mt-2 text-grey">tell fundi what&apos;s going on. nobody else sees this unless you want.</p>
        <div className="mt-5 space-y-2">
          {Object.entries(TEAM_PROBLEMS).map(([k, v], i) => (
            <label key={k} className="block cursor-pointer">
              <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-pill border border-transparent bg-fog px-4 py-3 text-[14px] peer-checked:border-cobalt peer-checked:bg-cobalt-tint peer-checked:text-cobalt">{v}</span>
            </label>
          ))}
        </div>
        <textarea name="note" rows={3} maxLength={500} placeholder="anything fundi should know (optional)" className="mt-4 w-full resize-none rounded-card bg-fog p-4 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" />
        <Button type="submit" className="mt-6">tell fundi</Button>
      </form>
    </div>
  );
}

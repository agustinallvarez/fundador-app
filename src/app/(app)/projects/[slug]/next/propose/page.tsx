import { NEXT_CHOICES } from "@/lib/projects/types";
import { Label } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";
import { proposeNext } from "../../../actions";

// Figma 15.02 · what's next: three paths. someone proposes, everyone votes. majority wins, ties go to keep building.
export default async function Propose({ params }: PageProps<"/projects/[slug]/next/propose">) {
  const { slug } = await params;
  const { idea, viewer } = await loadProject(slug);
  return (
    <div>
      <TopBar back={`/projects/${slug}/next`} />
      <form action={proposeNext} className="px-5 pb-10 lg:px-10">
        <input type="hidden" name="slug" value={slug} />
        <Label tone="cobalt">after demo day · {viewer.name.split(" ")[0]} proposes</Label>
        <h1 className="t-title mt-1">what&apos;s next for {idea.title}?</h1>
        <p className="t-small mt-2 text-grey">pick one. the team votes on it.</p>
        <div className="mt-5 space-y-2">
          {Object.entries(NEXT_CHOICES).map(([k, c], i) => (
            <label key={k} className="block cursor-pointer">
              <input type="radio" name="choice" value={k} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-card border border-line p-4 peer-checked:border-cobalt peer-checked:bg-cobalt-tint/40">
                <span className="block text-[14px] font-medium">{c.title}</span>
                <span className="t-small mt-0.5 block text-grey">{c.body}</span>
              </span>
            </label>
          ))}
        </div>
        <Button type="submit" className="mt-8">send to the team</Button>
      </form>
    </div>
  );
}

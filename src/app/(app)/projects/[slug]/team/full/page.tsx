import { Avatar, Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { Phi } from "@/components/ui/phi";
import { splitEquity } from "@/lib/projects/rules";
import { loadProject } from "../../data";

// Figma 14.01 · team full: every spot filled. the idea leaves discover, "full team" seal unlocks.
export default async function TeamFull({ params }: PageProps<"/projects/[slug]/team/full">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  const pct = splitEquity(idea.members.length);
  return (
    <div className="flex min-h-[calc(100dvh-84px)] flex-col px-5 pb-8 pt-10 lg:px-10">
      <div className="grid place-items-center"><Phi size={240} color="#4be3a1" dots={1100} /></div>
      <Label tone="cobalt" className="mt-6">full team · {idea.title}</Label>
      <h1 className="t-title mt-1">{idea.title} is complete.</h1>
      <p className="t-small mt-2 text-grey">{idea.members.length} owners, {pct}% each. week 1 starts monday and fundi already drafted the plan.</p>
      <div className="mt-6 flex gap-4">
        {idea.members.map((m) => (
          <div key={m.user.id} className="text-center">
            <Avatar src={m.user.avatarUrl} name={m.user.name} size={52} />
            <p className="t-label mt-1 text-grey">{pct}%</p>
          </div>
        ))}
      </div>
      <div className="mt-auto pt-8"><ButtonLink href={`/projects/${slug}`}>see week 1 plan</ButtonLink></div>
    </div>
  );
}

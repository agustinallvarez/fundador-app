import { redirect } from "next/navigation";
import { Chip, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { MAX_TEAM_SEATS } from "@/lib/plans";
import { loadProject } from "../data";
import { updateIdea } from "../../actions";

// Figma 14.07 · edit idea: title, pitch and open spots. changes show a small "edited" tag.
export default async function EditIdea({ params }: PageProps<"/projects/[slug]/edit">) {
  const { slug } = await params;
  const { idea, leader } = await loadProject(slug);
  if (!leader) redirect(`/projects/${slug}`);
  return (
    <form action={updateIdea}>
      <TopBar back={`/projects/${slug}`} title="edit idea" right={<button type="submit" className="t-small px-3 text-cobalt">save</button>} />
      <div className="px-5 pb-10 lg:px-10">
        <input type="hidden" name="slug" value={slug} />
        <Label>name</Label>
        <input name="title" defaultValue={idea.title} maxLength={40} required className="mt-1 h-12 w-full rounded-card bg-fog px-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt" />
        <Label className="mt-4">one line</Label>
        <textarea name="pitch" defaultValue={idea.pitch} maxLength={160} rows={3} required className="mt-1 w-full resize-none rounded-card bg-fog p-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt" />
        <Label className="mt-4">open spots</Label>
        <div className="mt-1 space-y-2">
          {idea.spots.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-card border border-line px-4 py-3">
              <span className="text-[14px]">{s.skill === "development" ? "dev" : s.skill}</span>
              {s.filledBy ? <Chip tone="mint">filled · {s.filledBy.name.split(" ")[0]}</Chip> : <Chip tone="cobalt">open</Chip>}
            </div>
          ))}
        </div>
        <Label className="mt-2">max {MAX_TEAM_SEATS} spots + you.</Label>
        <label className="mt-6 flex cursor-pointer items-center justify-between rounded-card border border-line p-4">
          <span>
            <span className="block text-[14px] font-medium">choose who joins</span>
            <span className="t-small block text-grey">people ask, you accept or pass within 3 days.</span>
          </span>
          <input type="checkbox" name="approval" defaultChecked={!!idea.approval} className="peer sr-only" />
          <span className="relative h-6 w-10 rounded-full bg-line transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-cobalt peer-checked:after:translate-x-4" />
        </label>
      </div>
    </form>
  );
}

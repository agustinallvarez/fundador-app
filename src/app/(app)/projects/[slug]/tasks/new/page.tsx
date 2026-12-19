import { Label } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";
import { createTask } from "../../../actions";

const field = "mt-1 h-12 w-full rounded-card bg-fog px-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt";

// "+" on tasks (Figma 04.03): every task has an owner, a size in hours and a day.
export default async function NewTask({ params }: PageProps<"/projects/[slug]/tasks/new">) {
  const { slug } = await params;
  const { idea, viewer, week } = await loadProject(slug);
  const weeks = idea.season?.demoDayWeek ?? 16;
  return (
    <div>
      <TopBar back={`/projects/${slug}/tasks`} title="new task" close />
      <form action={createTask} className="px-5 pb-10 lg:px-10">
        <input type="hidden" name="slug" value={slug} />
        <Label>what</Label>
        <input name="title" required minLength={2} maxLength={80} placeholder="landing hero + sections" className={field} />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <Label>owner</Label>
            <select name="ownerId" defaultValue={viewer.id} className={field}>
              {idea.members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}
            </select>
          </div>
          <div>
            <Label>week</Label>
            <select name="week" defaultValue={week} className={field}>
              {Array.from({ length: weeks - week + 1 }, (_, i) => week + i).map((w) => <option key={w} value={w}>week {String(w).padStart(2, "0")}</option>)}
            </select>
          </div>
          <div>
            <Label>size (hours)</Label>
            <input name="hours" type="number" min={0.5} max={40} step={0.5} defaultValue={2} className={field} />
          </div>
          <div>
            <Label>due</Label>
            <input name="dueOn" type="date" className={field} />
          </div>
        </div>
        <Label className="mt-4">steps · one per line (optional)</Label>
        <textarea name="steps" rows={3} maxLength={600} className="mt-1 w-full resize-none rounded-card bg-fog p-4 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" />
        <Button type="submit" className="mt-6">add task</Button>
      </form>
    </div>
  );
}

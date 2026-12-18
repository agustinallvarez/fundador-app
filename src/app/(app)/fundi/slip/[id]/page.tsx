import { notFound } from "next/navigation";
import { TopBar } from "@/components/app/top-bar";
import { firstName } from "@/lib/fundi/engine";
import type { SlipOption } from "@/lib/fundi/types";
import { loadEvent } from "../../data";
import { SlipPicker } from "./picker";

export const metadata = { title: "something slipped" };

// Something slipped (Figma 05.04): three honest options, never blame. The owner picks.
export default async function SlipPage({ params }: PageProps<"/fundi/slip/[id]">) {
  const { id } = await params;
  const data = await loadEvent(id);
  if (!data || data.event.kind !== "slip") notFound();
  const { event, project } = data;
  const task = project.tasks.find((t) => t.id === event.payload?.taskId);
  const options = (event.payload?.options as SlipOption[] | undefined) ?? [];
  const late = Number(event.payload?.daysLate ?? 1);
  const back = `/fundi?team=${project.idea.slug}`;
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar dark back={back} />
      <div className="px-5 pb-8">
        <span className="t-label inline-flex items-center gap-1.5 rounded-pill bg-red-tint px-2 py-1 text-red"><span className="size-1.5 rounded-full bg-red" />{late} day{late > 1 ? "s" : ""} late</span>
        <h1 className="t-title mt-3">{task?.title ?? event.title?.replace(/ slipped$/, "")} slipped.</h1>
        <p className="t-small mt-2 text-white/65">{event.body}</p>
        <SlipPicker eventId={event.id} options={options.map(({ id, title, body }) => ({ id, title, body }))} owner={firstName(task?.owner ?? null)} back={back} open={event.needsAction} />
      </div>
    </div>
  );
}

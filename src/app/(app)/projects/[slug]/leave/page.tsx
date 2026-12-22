import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../data";
import { LeaveButton } from "./leave-button";

// Leaving works like being removed: you stop being an owner, keep your seals, and the spot reopens.
export default async function Leave({ params }: PageProps<"/projects/[slug]/leave">) {
  const { slug } = await params;
  const { idea, viewer, leader } = await loadProject(slug);
  if (leader) redirect(`/projects/${slug}/pause`);
  const p = await db.removePreview(idea.id, viewer.id);
  return (
    <div>
      <TopBar back={`/projects/${slug}`} close />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">{idea.title} · leave</Label>
        <h1 className="t-title mt-1">leave {idea.title}?</h1>
        <div className="mt-5 rounded-card bg-fog p-4">
          <Label>what happens</Label>
          <p className="t-small mt-1">you stop being an owner and keep your seals. the {p.ownersAfter} who stay hold {p.eachAfter}% each. your open tasks go back to {idea.owner.name}, and your spot opens again in discover.</p>
        </div>
        <LeaveButton slug={slug} />
      </div>
    </div>
  );
}

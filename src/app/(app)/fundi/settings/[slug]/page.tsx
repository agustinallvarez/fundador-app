import { notFound } from "next/navigation";
import { TopBar } from "@/components/app/top-bar";
import { db } from "@/lib/data";
import { projectFundi } from "@/lib/fundi/access";
import { fundiDb } from "@/lib/fundi/store";
import { FundiToggles } from "./toggles";

export const metadata = { title: "fundi settings" };

// Project settings (Figma 18.05): transparent about whose plan powers fundi here.
export default async function FundiSettingsPage({ params }: PageProps<"/fundi/settings/[slug]">) {
  const { slug } = await params;
  const [viewer, project] = await Promise.all([db.viewer(), fundiDb.projectBySlug(slug)]);
  if (!project) notFound();
  const { level, via } = projectFundi(project.leader, viewer!.plan);
  const isLeader = project.idea.owner.id === viewer!.id;
  const status = level === "full" ? `full pm · via ${via}` : level === "paused" ? "paused · leader's plan ended" : level === "basic" ? "basic · your tasks and reminders" : "off";
  return (
    <div className="min-h-dvh bg-white lg:mx-10 lg:mt-10 lg:min-h-0 lg:overflow-hidden lg:rounded-card">
      <TopBar back={`/fundi?team=${slug}`} title={`${project.idea.title} · settings`} />
      <div className="px-5 pb-8">
        <div className="flex items-start justify-between border-b border-line py-4">
          <div><p className="text-[15px]">fundi</p><p className="t-small text-grey">{status}</p></div>
          <span className={`t-label ${level === "full" ? "text-[#1a9e66]" : "text-grey"}`}>{level === "full" ? "on" : level}</span>
        </div>
        <FundiToggles ideaId={project.idea.id} initial={project.settings} editable={isLeader} />
        <div className="mt-8 rounded-card bg-fog p-4">
          <p className="t-label text-grey">why you see this</p>
          <p className="t-small mt-1">fundi is paid by the project leader. if their plan changes, the team is told first.</p>
          {!isLeader && <p className="t-small mt-2 text-grey">only {project.idea.owner.name.split(" ")[0]} can change these.</p>}
        </div>
      </div>
    </div>
  );
}

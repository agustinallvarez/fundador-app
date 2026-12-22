import { db } from "@/lib/data";
import { weekLabel } from "@/lib/season";
import { projectWeek } from "@/lib/season";
import { ProjectTabs } from "./project-tabs";
import { RouteTransition } from "@/components/app/route-transition";

// Desktop: every project screen shares one header with the project's tabs, so you always know
// where you are and can jump between the week, tasks, chat, team and season. Mobile keeps its own bars.
export default async function ProjectLayout({ children, params }: LayoutProps<"/projects/[slug]">) {
  const { slug } = await params;
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  const member = !!idea && !!viewer && idea.members.some((m) => m.user.id === viewer.id);
  if (!member) return <RouteTransition scope="project">{children}</RouteTransition>;
  const week = Math.max(1, projectWeek(idea!));
  return (
    <>
      <ProjectTabs
        slug={slug}
        title={idea!.title}
        sub={idea!.season ? `${idea!.season.name} · ${weekLabel(week, idea!.season)}` : "season not started yet"}
        leader={idea!.owner.id === viewer!.id}
        requests={!!idea!.approval}
      />
      <RouteTransition scope="project">{children}</RouteTransition>
    </>
  );
}

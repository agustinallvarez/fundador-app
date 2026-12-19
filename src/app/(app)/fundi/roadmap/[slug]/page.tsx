import Link from "next/link";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/app/top-bar";
import { Label } from "@/components/ui/bits";
import { db } from "@/lib/data";
import { draftRoadmap, fundiWeek, skillsOf } from "@/lib/fundi/engine";
import { fundiDb } from "@/lib/fundi/store";
import { pad } from "@/lib/season";
import { RoadmapEditor } from "./editor";

export const metadata = { title: "12-week plan" };

// The 12-week plan: one milestone a week, drafted by fundi, approved by the leader.
export default async function RoadmapPage({ params, searchParams }: PageProps<"/fundi/roadmap/[slug]">) {
  const { slug } = await params;
  const { approved } = (await searchParams) as { approved?: string };
  const [viewer, project] = await Promise.all([db.viewer(), fundiDb.projectBySlug(slug)]);
  if (!project) notFound();
  const isLeader = project.idea.owner.id === viewer!.id;
  const roadmap = project.roadmap;
  const week = fundiWeek(project.idea);
  const back = `/fundi?team=${slug}`;

  if (!roadmap) {
    return (
      <div className="dark-surface min-h-dvh">
        <TopBar dark back={back} title="12-week plan" />
        <div className="px-5 pb-8">
          <Label tone="mint">{project.idea.title}</Label>
          <h1 className="t-title mt-1">{isLeader ? "let's draft your 12 weeks." : "no plan yet."}</h1>
          <p className="t-small mt-2 text-white/60">{isLeader ? "answer five questions and fundi drafts one milestone a week, from first conversations to demo day." : `${project.idea.owner.name.split(" ")[0]} drafts the plan with fundi. you'll see it here.`}</p>
          <ol className="mt-6 space-y-1.5 opacity-40">{draftRoadmap(skillsOf(project), 12).slice(0, 4).map((m) => <li key={m.week} className="t-small">w{pad(m.week)} · {m.title}</li>)}</ol>
          {isLeader && <Link href={`/fundi/interview/${slug}`} className="mt-10 flex h-12 items-center justify-center rounded-pill bg-mint text-[15px] font-medium text-ink">plan with fundi</Link>}
        </div>
      </div>
    );
  }

  return (
    <div className="dark-surface min-h-dvh">
      <TopBar dark back={back} title={`${roadmap.weeks}-week plan`} />
      <div className="px-5 pb-8">
        <Label tone="mint">{project.idea.title} · {roadmap.approvedAt ? "approved" : "draft"}</Label>
        <h1 className="t-title mt-1">{approved ? "the plan is live." : roadmap.approvedAt ? `week ${pad(week)}: ${roadmap.milestones.find((m) => m.week === week)?.title ?? "demo day"}` : "your plan, drafted by fundi."}</h1>
        {isLeader && !roadmap.approvedAt ? (
          <RoadmapEditor slug={slug} milestones={roadmap.milestones} />
        ) : (
          <ol className="mt-6">
            {roadmap.milestones.map((m) => (
              <li key={m.week} className="grid grid-cols-[44px_1fr] gap-2 border-t border-white/10 py-3">
                <span className={`t-label pt-0.5 ${m.week === week ? "text-mint" : m.week < week ? "text-white/30" : "text-white/50"}`}>w{pad(m.week)}</span>
                <span>
                  <span className={`block text-[14px] ${m.week < week ? "text-white/45" : ""}`}>{m.title}</span>
                  <span className="t-small block text-white/50">{m.outcome}</span>
                  <span className="t-label mt-1 block text-white/30">{m.owners.join(" · ")}</span>
                </span>
              </li>
            ))}
            <li className="grid grid-cols-[44px_1fr] gap-2 border-t border-white/10 py-3"><span className="t-label text-mint">demo</span><span className="text-[14px]">demo day · live online</span></li>
          </ol>
        )}
      </div>
    </div>
  );
}

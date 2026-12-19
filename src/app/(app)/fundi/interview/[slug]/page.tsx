import { notFound, redirect } from "next/navigation";
import { TopBar } from "@/components/app/top-bar";
import { FundiFigure } from "@/components/ui/fundi-figure";
import { Label } from "@/components/ui/bits";
import { db } from "@/lib/data";
import { canInterview } from "@/lib/fundi/access";
import { fundiDb } from "@/lib/fundi/store";
import { startInterview } from "../../actions";
import { InterviewChat } from "./chat";

export const metadata = { title: "plan with fundi" };

// Onboarding interview: five questions, then fundi drafts the 12-week plan for your idea.
export default async function InterviewPage({ params }: PageProps<"/fundi/interview/[slug]">) {
  const { slug } = await params;
  const [viewer, project] = await Promise.all([db.viewer(), fundiDb.projectBySlug(slug)]);
  if (!project) notFound();
  if (project.idea.owner.id !== viewer!.id) redirect(`/fundi/roadmap/${slug}`);
  if (!canInterview(viewer!.plan)) redirect("/plans?for=fundi");
  const iv = await fundiDb.interview(project.idea.id);

  if (!iv?.turns.length) {
    return (
      <div className="dark-surface flex min-h-dvh flex-col">
        <TopBar dark back="/fundi" close />
        <div className="flex flex-1 flex-col px-5 pb-[108px] lg:pb-8">
          <div className="flex justify-center py-4"><FundiFigure state="forming" size={240} /></div>
          <Label tone="mint">{project.idea.title} · plan with fundi</Label>
          <h1 className="t-title mt-2">five questions, then your 12 weeks.</h1>
          <p className="t-small mt-2 text-white/60">two minutes. i&apos;ll turn your answers into one milestone a week, from first conversations to demo day. you can change anything after.</p>
          <form action={startInterview.bind(null, slug)} className="mt-auto pt-10">
            <button className="h-12 w-full rounded-pill bg-mint text-[15px] font-medium text-ink">start</button>
          </form>
        </div>
      </div>
    );
  }
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar dark back="/fundi" close title="plan with fundi" />
      <InterviewChat slug={slug} turns={iv.turns} done={!!iv.doneAt} />
    </div>
  );
}

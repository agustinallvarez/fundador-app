import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/data";
import { TopBar } from "@/components/app/top-bar";
import { IdeaCta, IdeaPanel } from "@/components/app/idea-panel";
import { OwnerIdea, isRunning, setupState } from "@/components/app/idea-setup";
import Link from "next/link";

export default async function IdeaDetail({ params }: PageProps<"/discover/[slug]">) {
  const { slug } = await params;
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea) notFound();

  // Your own idea: show where it stands and what to do next, not the join view.
  if (idea.members.some((m) => m.user.id === viewer!.id)) {
    if (isRunning(idea) && idea.members.length > 1) redirect(`/projects/${idea.slug}`); // your running team lives in projects
    const { roadmap, interviewDone } = await setupState(idea);
    const leader = idea.owner.id === viewer!.id;
    return (
      <div className="desk-wide pb-16">
        <TopBar back="/discover" title="discover" />
        <div className="px-5 lg:px-10 lg:pt-4">
          <OwnerIdea idea={idea} roadmap={roadmap} interviewDone={interviewDone} leader={leader} actions={<>
            <Link href={`/projects/${idea.slug}`} className="t-small inline-flex h-10 items-center rounded-pill px-6 font-medium bg-cobalt text-white">open project</Link>
            {leader && <Link href={`/projects/${idea.slug}/edit`} className="t-small inline-flex h-10 items-center rounded-pill px-6 font-medium border border-line hover:border-ink/30">edit idea</Link>}
            {leader && <Link href={`/projects/${idea.slug}/team`} className="t-small inline-flex h-10 items-center rounded-pill px-6 font-medium border border-line hover:border-ink/30">invite people</Link>}
          </>} />
        </div>
      </div>
    );
  }

  return (
    <div className="desk-wide pb-28 lg:pb-12">
      <TopBar back="/discover" title="discover" />
      <div className="px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-10 lg:px-10 lg:pt-2">
        <div className="min-w-0 lg:max-w-[640px]"><IdeaPanel idea={idea} viewer={viewer!} /></div>
        {/* desktop: the decision stays in view next to the idea */}
        <aside className="hidden rounded-card border border-line bg-white p-6 lg:sticky lg:top-8 lg:block">
          <p className="t-label text-grey">if you join</p>
          <ul className="mt-3 space-y-3 text-[14px]">
            <li><p className="font-medium">equal parts</p><p className="t-small text-grey">every owner holds the same share, the idea owner too.</p></li>
            <li><p className="font-medium">up to 12 weeks, then demo day</p><p className="t-small text-grey">fundi gives you 2–3 tasks a week, sized to your hours.</p></li>
            <li><p className="font-medium">leave anytime in week 1</p><p className="t-small text-grey">after that, tell the team first. parts are always equal.</p></li>
          </ul>
          <div className="mt-6"><IdeaCta idea={idea} viewer={viewer!} /></div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 bg-gradient-to-t from-white via-white to-white/0 px-5 pb-4 pt-6 lg:hidden">
        <div className="mx-auto max-w-[440px]">
          <IdeaCta idea={idea} viewer={viewer!} />
        </div>
      </div>
    </div>
  );
}

import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { TopBar } from "@/components/app/top-bar";
import { IdeaCta, IdeaPanel } from "@/components/app/idea-panel";
import { OwnerIdea, setupState } from "@/components/app/idea-setup";
import Link from "next/link";

export default async function IdeaDetail({ params }: PageProps<"/discover/[slug]">) {
  const { slug } = await params;
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea) notFound();

  // Your own idea: show where it stands and what to do next, not the join view.
  if (idea.members.some((m) => m.user.id === viewer!.id)) {
    const { roadmap, interviewDone } = await setupState(idea);
    const leader = idea.owner.id === viewer!.id;
    return (
      <div className="pb-16">
        <TopBar back="/discover" />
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
    <div className="pb-28 lg:max-w-[640px]">
      <TopBar back="/discover" />
      <div className="px-5 lg:px-10">
        <IdeaPanel idea={idea} viewer={viewer!} />
      </div>

      <div className="fixed inset-x-0 bottom-[60px] z-30 bg-gradient-to-t from-white via-white to-white/0 px-5 pb-4 pt-6 lg:bottom-0 lg:left-[240px]">
        <div className="mx-auto max-w-[440px]">
          <IdeaCta idea={idea} viewer={viewer!} />
        </div>
      </div>
    </div>
  );
}

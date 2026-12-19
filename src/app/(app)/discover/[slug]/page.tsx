import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { TopBar } from "@/components/app/top-bar";
import { IdeaCta, IdeaPanel } from "@/components/app/idea-panel";

export default async function IdeaDetail({ params }: PageProps<"/discover/[slug]">) {
  const { slug } = await params;
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea) notFound();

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

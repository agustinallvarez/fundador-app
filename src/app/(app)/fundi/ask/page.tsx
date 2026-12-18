import { redirect } from "next/navigation";
import { TopBar } from "@/components/app/top-bar";
import { CAPS } from "@/lib/fundi/access";
import { AskFundi } from "../ask";
import { loadFundi } from "../data";

export const metadata = { title: "ask fundi" };

export default async function AskPage({ searchParams }: PageProps<"/fundi/ask">) {
  const { team } = (await searchParams) as { team?: string };
  const { project, access } = await loadFundi(team);
  if (!project || !CAPS[access.level].ask) redirect("/fundi");
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar dark back={`/fundi?team=${project.idea.slug}`} title="ask fundi" />
      <AskFundi ideaId={project.idea.id} ideaTitle={project.idea.title} basic={access.level !== "full"} />
    </div>
  );
}

import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";
import { Rehearsal } from "./rehearsal";

// Figma 06.03 · a timed run-through. fundi listens and gives two or three concrete notes.
export default async function Rehearse({ params }: PageProps<"/projects/[slug]/demo-day/rehearse">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  return (
    <div className="dark-surface min-h-dvh">
      <TopBar back={`/projects/${slug}/season`} title="rehearsal" close dark />
      <Rehearsal title={idea.title} />
    </div>
  );
}

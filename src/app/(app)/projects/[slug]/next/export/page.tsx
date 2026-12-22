import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";

// after season wrapped: the team takes the project to market outside fundador. export plan, tasks, chat and the equal-parts agreement.
export default async function Export({ params }: PageProps<"/projects/[slug]/next/export">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  const api = `/api/projects/${slug}/export`;
  const rows = [
    ["plan + tasks", "csv", `${api}?part=tasks`],
    ["team chat", "txt", `${api}?part=chat`],
    ["equal-parts agreement", `md · ${idea.members.length} owners`, `${api}?part=agreement`],
  ];
  return (
    <div>
      <TopBar back={`/projects/${slug}/next`} />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">ready for market · everything is yours</Label>
        <h1 className="t-title mt-1">take {idea.title} to market.</h1>
        <p className="t-small mt-2 text-grey">the season is over, the building isn&apos;t. download what you built and keep going together, in equal parts.</p>
        <div className="mt-5">
          {rows.map(([t, m, href]) => (
            <a key={t} href={href} download className="flex items-center gap-3 border-b border-line py-3">
              <span className="text-cobalt">↑</span>
              <div className="flex-1"><p className="text-[14px]">{t}</p><p className="t-label text-grey">{m}</p></div>
              <span className="text-grey">›</span>
            </a>
          ))}
        </div>
        <p className="t-small mt-5 rounded-card bg-fog p-4 text-grey">the project stays read-only here, so seals and history keep working.</p>
        <ButtonLink href={`${api}?part=all`} className="mt-8">export all</ButtonLink>
      </div>
    </div>
  );
}

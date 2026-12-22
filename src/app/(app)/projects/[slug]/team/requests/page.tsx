import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { hoursUntil } from "@/lib/season";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../../data";
import { Decide } from "./decide";

// Figma 14.05 · who wants to join: the leader picks. answer within 3 days or the spot stays open.
export default async function Requests({ params }: PageProps<"/projects/[slug]/team/requests">) {
  const { slug } = await params;
  const { idea, leader } = await loadProject(slug);
  if (!leader) redirect(`/projects/${slug}/team`);
  const list = await db.applicants(idea.id);
  const skills = [...new Set(list.map((a) => a.skill))];
  return (
    <div>
      <TopBar back={`/projects/${slug}/team`} />
      <div className="px-5 pb-10 lg:px-10">
        <Label tone="cobalt">{idea.title} · {skills.length ? skills.join(" + ") + " spot" : "requests"}</Label>
        <h1 className="t-title mt-1">who wants to join</h1>
        <p className="t-small mt-2 text-grey">
          {idea.approval ? "founder plan: you pick who joins. answer within 3 days or the spot stays open." : "anyone with the skill joins right away. turn on “choose who joins” in edit idea to pick."}
        </p>
        <div className="mt-5 space-y-3">
          {list.map((a) => {
            const hoursLeft = hoursUntil(a.expiresAt);
            return (
              <div key={a.id} className="rounded-card border border-line p-4">
                <div className="flex items-start gap-3">
                  <Avatar src={a.user.avatarUrl} name={a.user.name} size={36} />
                  <div className="flex-1">
                    <p className="text-[14px] font-medium">{a.user.name}</p>
                    <p className="t-label text-grey">{a.meta} · {hoursLeft}h to answer</p>
                  </div>
                  <Chip tone="mint">{a.fitPct}% fit</Chip>
                </div>
                <Decide slug={slug} id={a.id} />
              </div>
            );
          })}
          {!list.length && <p className="t-small py-10 text-center text-grey">no requests right now. fundi tells you when someone asks.</p>}
        </div>
      </div>
    </div>
  );
}

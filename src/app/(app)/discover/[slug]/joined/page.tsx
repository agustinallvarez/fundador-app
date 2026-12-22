import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { equityPct } from "@/lib/plans";
import { Avatar } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { FundiMini } from "@/components/ui/fundi-mark";

// Figma 02.05 "you're in" — full cobalt moment.
export default async function Joined({ params, searchParams }: PageProps<"/discover/[slug]/joined">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea) notFound();
  if (sp.requested) {
    // founder idea with "choose who joins" on: the leader answers within 3 days
    return (
      <div className="px-5 pt-16 lg:px-10">
        <p className="t-label text-cobalt">{idea.title} · request sent</p>
        <h1 className="t-title mt-1">{idea.owner.name} picks who joins.</h1>
        <p className="t-small mt-3 max-w-[320px] text-grey">you&apos;ll hear back within 3 days. if there&apos;s no answer, the request closes and the spot stays open.</p>
        <div className="mt-8 space-y-2">
          <ButtonLink href="/discover">see more ideas</ButtonLink>
          <ButtonLink href={`/discover/${slug}`} variant="secondary">back to {idea.title}</ButtonLink>
        </div>
      </div>
    );
  }
  const pct = equityPct(idea.members.length);
  const myTasks = (await db.tasks(idea.id)).filter((t) => t.owner?.id === viewer!.id && t.status !== "done").slice(0, 3);
  const others = idea.members.filter((m) => m.user.id !== viewer!.id).map((m) => m.user.name);
  const mine = idea.members.find((m) => m.user.id === viewer!.id);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-cobalt px-6 pb-[calc(32px+env(safe-area-inset-bottom))] pt-[calc(64px+env(safe-area-inset-top))] text-white lg:left-[232px]">
      <div className="anim-rise mx-auto flex w-full max-w-[440px] flex-1 flex-col">
        <h1 className="text-[44px] font-medium leading-none tracking-[-0.05em]">you&apos;re in.</h1>
        <p className="t-body mt-3 text-white/80">{idea.title} now has a {mine?.skill ?? "new member"}. {others.join(", ")} just got the news.</p>
        <div className="mt-8 flex gap-3">
          {idea.members.map((m) => (
            <div key={m.user.id} className="text-center">
              <Avatar src={m.user.avatarUrl} name={m.user.name} size={56} className={m.user.id === viewer!.id ? "ring-2 ring-mint" : ""} />
              <p className="t-label mt-1.5 text-white/80">{pct}%</p>
              {m.user.id === viewer!.id && <p className="t-label text-mint">your part</p>}
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-card bg-white p-4 text-ink">
          <p className="t-label text-cobalt">{myTasks.length ? "ready for you" : "your first tasks"}</p>
          {myTasks.length ? myTasks.map((t) => (
            <div key={t.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
              <span className="size-5 rounded-full border border-line" />
              <span className="flex-1 text-[14px]">{t.title}</span>
              <span className="t-label rounded-pill bg-fog px-2 text-grey">{t.hours}h</span>
            </div>
          )) : (
            <p className="t-small py-3 text-grey">fundi plans the team&apos;s week every monday. yours will show up here and in {idea.title}.</p>
          )}
        </div>
        <div className="mt-auto">
          <p className="mx-auto mb-3 flex w-fit items-center gap-2 rounded-pill bg-night px-3 py-1.5 text-[12px]"><FundiMini /> {myTasks.length ? "fundi drafted your week" : "fundi is on it"}</p>
          <ButtonLink href={`/projects/${idea.slug}`} variant="white">open {idea.title}</ButtonLink>
        </div>
      </div>
    </div>
  );
}

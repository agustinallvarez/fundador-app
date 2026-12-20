import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/data";
import { equityPct, hasPlan } from "@/lib/plans";
import { AvatarStack, Divider, Label } from "@/components/ui/bits";
import { Sheet } from "@/components/ui/sheet";
import { JoinButton } from "./join-button";

export default async function Join({ params, searchParams }: PageProps<"/discover/[slug]/join">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea) notFound();
  const skill = String(sp.skill ?? "");
  // No plan → the paywall sheet (Figma 20.03). After paying we come straight back here.
  if (!hasPlan(viewer!.plan)) redirect(`/plans?for=join&idea=${slug}&skill=${skill}`);
  const pct = equityPct(idea.members.length + Math.max(1, idea.spots.filter((s) => !s.filledBy).length)); // equal parts once the team is full
  const names = idea.members.map((m) => m.user.name);
  const stillOpen = idea.spots.filter((s) => !s.filledBy).length - 1; // other spots left after yours

  return (
    <Sheet>
      <Label tone="cobalt">join {idea.title}</Label>
      <h2 className="t-title mt-1">you&apos;ll own {pct}%.</h2>
      <div className="mt-3"><AvatarStack people={[...idea.members.map((m) => m.user), viewer!]} size={30} /></div>
      <p className="t-small mt-2 text-grey">{names.join(", ")} and you{stillOpen > 0 ? `, plus ${stillOpen} more spot${stillOpen > 1 ? "s" : ""} to fill` : ""}. equal parts, {pct}% each.</p>
      <div className="mt-4 divide-y divide-line">
        {[
          ["equal equity", "every member owns the same part, the idea owner too."],
          [`up to 12 weeks, one season`, `${idea.season?.name ?? "this season"} · demo day ${idea.season?.demoDay ?? ""}`],
          ["leave anytime in week 1", "after that, tell the team first. equal parts, always."],
        ].map(([t, b]) => (
          <div key={t} className="py-3">
            <p className="text-[14px] font-medium">{t}</p>
            <p className="t-small text-grey">{b}</p>
          </div>
        ))}
      </div>
      <Divider className="mb-4" />
      <JoinButton slug={slug} skill={skill} />
      <p className="t-label mt-3 text-center text-grey">included in {viewer!.plan}</p>
    </Sheet>
  );
}

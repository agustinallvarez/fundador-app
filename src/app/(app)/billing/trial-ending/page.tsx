import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { daysLeft, money, weekday } from "@/lib/billing";
import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { btn } from "../ui";

export const metadata = { title: "your trial ends soon" };

// Figma 13.04: day 5. Show what fundi already did, so the choice is concrete.
export default async function TrialEnding() {
  const [viewer, b] = await Promise.all([db.viewer(), db.billing()]);
  if (b.status !== "trialing" || !b.subscribedTier) redirect("/billing");
  if (b.founding?.phase === "free_builder") redirect("/billing/founding");

  const [projects, fundi] = await Promise.all([db.myProjects(), db.fundiFeed()]);
  const tasks = (await Promise.all(projects.map((p) => db.tasks(p.id)))).flat();
  const people = new Set(projects.flatMap((p) => p.members.map((m) => m.user.id)).filter((id) => id !== viewer!.id));
  const rescued = fundi.filter((e) => e.kind === "slip").length;
  const team = projects[0];
  const left = daysLeft(b.trialEndsAt);

  return (
    <div>
      <TopBar back="/discover" close />
      <div className="mx-auto max-w-[440px] px-5 pb-10">
        <Label tone="cobalt">{left} day{left === 1 ? "" : "s"} left</Label>
        <h1 className="t-title mt-1">your trial ends {weekday(b.trialEndsAt)}.</h1>
        <p className="t-small mt-2 text-grey">
          keep {b.subscribedTier} and fundi keeps running {team?.title ?? "your week"}. or pick another plan.
        </p>

        <div className="mt-5 rounded-card bg-night p-4 text-white">
          <Label tone="mint">in {Math.max(1, 7 - left)} days fundi</Label>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[[tasks.length, "tasks planned"], [people.size, "people matched"], [rescued, "plan rescued"]].map(([n, l]) => (
              <div key={l}><p className="text-[28px] font-medium tracking-tight">{n}</p><p className="t-label text-white/55">{l}</p></div>
            ))}
          </div>
          {team && <p className="t-label mt-3 text-white/55">{team.title} · on track</p>}
        </div>

        <div className="mt-10 space-y-2.5">
          <ButtonLink href="/discover">keep {b.subscribedTier} · {money(b.monthly)}/mo</ButtonLink>
          <a href="/plans?for=change" className={btn("secondary")}>change plan</a>
        </div>
      </div>
    </div>
  );
}

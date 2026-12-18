import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { PLANS } from "@/lib/plans";
import { shortDate } from "@/lib/billing";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { cancelPlan, changePlan } from "../actions";
import { ActionButton, Dot } from "../ui";

export const metadata = { title: "cancel plan" };

// Figma 13.07: honest about what changes. Ideas you lead pause, teams you joined stay.
export default async function Cancel() {
  const [viewer, b, projects] = await Promise.all([db.viewer(), db.billing(), db.myProjects()]);
  if (!b.subscribedTier || b.cancelAt || b.status === "canceled") redirect("/billing");
  const tier = b.subscribedTier;
  const end = shortDate(b.status === "trialing" ? b.trialEndsAt : b.periodEnd);
  const leading = projects.filter((p) => p.owner.id === viewer!.id && p.status !== "launched").length;

  const rows = [
    { tone: "mint" as const, t: "stays", b: "your profile, seals and the parts you vested." },
    {
      tone: "amber" as const, t: "pauses",
      b: leading ? `the ${leading} project${leading === 1 ? "" : "s"} you lead and the teams you joined, until you come back.` : "the teams you joined, until you come back.",
    },
    { tone: "red" as const, t: "stops", b: `fundi, discover and team chat after ${end}.` },
  ];

  return (
    <div>
      <TopBar back="/billing" />
      <div className="mx-auto max-w-[440px] px-5 pb-10">
        <Label tone="cobalt">{tier} · ends {end}</Label>
        <h1 className="t-title mt-1">before you cancel.</h1>
        <p className="t-small mt-2 text-grey">here is exactly what changes.</p>
        <div className="mt-5 space-y-2.5">
          {rows.map((r) => (
            <div key={r.t} className="rounded-card border border-line p-4">
              <p className="flex items-center gap-2 text-[15px] font-medium"><Dot tone={r.tone} />{r.t}</p>
              <p className="t-small mt-1 text-grey">{r.b}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 space-y-2.5">
          {tier !== "builder" && <ActionButton action={changePlan.bind(null, "builder", "/billing")}>switch to builder · ${PLANS.builder.price}</ActionButton>}
          <ActionButton action={cancelPlan} variant="danger">cancel at end of period</ActionButton>
        </div>
      </div>
    </div>
  );
}

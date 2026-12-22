import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { daysLeft, shortDate, money } from "@/lib/billing";
import { Chip, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { openPortal } from "../actions";
import { ActionButton } from "../ui";

export const metadata = { title: "payment failed" };

// Figma 13.05: 3 days of grace. The team keeps working, only the member sees this.
export default async function PaymentFailed() {
  const [b, projects] = await Promise.all([db.billing(), db.myProjects()]);
  if (b.status !== "past_due") redirect("/billing");
  const inGrace = b.tier !== "none";
  const left = daysLeft(b.graceUntil);
  const month = new Date().toLocaleDateString("en-GB", { month: "long" }).toLowerCase();
  const team = projects[0]?.title ?? "your team";

  return (
    <div>
      <TopBar back="/billing" close />
      <div className="mx-auto max-w-[440px] px-5 pb-10">
        <h1 className="t-title">{inGrace ? "your payment didn't go through." : "your plan is paused."}</h1>
        <p className="t-small mt-2 text-grey">
          {inGrace
            ? `your bank declined the ${money(b.monthly)} for ${month}. we'll try again on ${shortDate(b.graceUntil)}.`
            : "update your card to get back in. your teams, seals and parts are safe."}
        </p>
        <Chip tone="red" className="mt-4"><span className="size-1.5 rounded-full bg-red" />{inGrace ? `${left} day${left === 1 ? "" : "s"} of grace` : "grace is over"}</Chip>

        <div className="mt-4 rounded-card bg-fog p-4">
          <Label>meanwhile</Label>
          <p className="t-small mt-1">
            {inGrace ? `${team} keeps working and fundi keeps planning. your team doesn't see this.` : `${team} keeps going without you until you're back.`}
          </p>
        </div>

        <div className="mt-10 space-y-2.5">
          <ActionButton action={openPortal.bind(null, "card", "/billing")}>update card</ActionButton>
          <ActionButton action={openPortal.bind(null, "home", "/billing")} variant="secondary">pay another way</ActionButton>
        </div>
      </div>
    </div>
  );
}

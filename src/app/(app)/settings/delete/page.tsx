import { TopBar } from "@/components/app/top-bar";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/data";
import { LEGAL_CONTACT } from "@/components/legal/legal-page";
import { AppleManage } from "@/components/billing/apple-manage";
import { isNativeApp } from "@/lib/native";
import { deleteMyAccount } from "../actions";

export const metadata = { title: "delete account" };

const ERRORS: Record<string, string> = { confirm: "type delete to confirm.", server: `something failed and your account is still here. try again or write to ${LEGAL_CONTACT}.` };

export default async function DeleteAccount({ searchParams }: PageProps<"/settings/delete">) {
  const { error } = await searchParams;
  const [viewer, projects, b, native] = await Promise.all([db.viewer(), db.myProjects(), db.billing(), isNativeApp()]);
  const apple = b.provider === "apple" && !b.cancelAt;
  const led = projects.filter((p) => p.owner.id === viewer!.id);
  const shared = led.filter((p) => p.members.length > 1).map((p) => p.title);
  const solo = led.filter((p) => p.members.length <= 1).map((p) => p.title);
  return (
    <div>
      <TopBar back="/settings?s=account" title="delete account" />
      <form action={deleteMyAccount} className="mx-auto max-w-[560px] px-5 pb-12 pt-4 lg:pt-10">
        <h1 className="t-title">delete your account?</h1>
        <p className="t-body mt-2 text-grey">this can&apos;t be undone. it happens right away.</p>
        <ul className="mt-6 divide-y divide-line border-y border-line text-[14px]">
          <li className="py-3">your profile, messages, check-ins and seals are deleted.</li>
          {!apple && b.subscribedTier && <li className="py-3">your membership is cancelled now, with no more charges.</li>}
          {shared.length > 0 && <li className="py-3">{shared.join(", ")}: your team keeps it and the longest-standing member leads.</li>}
          {solo.length > 0 && <li className="py-3">{solo.join(", ")}: deleted, nobody else is on the team.</li>}
        </ul>
        {apple && (
          <div className="mt-6 rounded-card bg-red-tint p-4">
            <p className="t-small text-red">apple bills your plan and only you can stop it. cancel it first, or apple keeps charging you after your account is gone{native ? "." : ": settings on your iphone → your name → subscriptions."}</p>
            {native && <AppleManage />}
          </div>
        )}
        <label className="t-label mt-6 block text-grey" htmlFor="confirm">type delete to confirm</label>
        <input id="confirm" name="confirm" required autoComplete="off" autoCapitalize="none" className="mt-2 h-12 w-full rounded-[12px] bg-fog px-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt" />
        {typeof error === "string" && <p role="alert" className="t-small mt-3 text-red">{ERRORS[error] ?? ERRORS.server}</p>}
        <Button type="submit" variant="dark" className="mt-6">delete my account</Button>
      </form>
    </div>
  );
}

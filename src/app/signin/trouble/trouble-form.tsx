"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { clsx } from "clsx";
import { Button } from "@/components/ui/button";
import { IconCheck } from "@/components/ui/icons";
import { requestRecovery } from "@/app/inbox-actions";

const REASONS = [
  { id: "no_code", title: "the code never arrives", sub: "check spam, or we resend it to another inbox" },
  { id: "lost_email", title: "i lost access to that email", sub: "we verify you and move the account" },
  { id: "compromised", title: "someone else is in my account", sub: "we lock it right away" },
] as const;

const input = "h-12 w-full rounded-[12px] border border-line px-4 text-[15px] outline-none focus:border-cobalt";

export function TroubleForm() {
  const [reason, setReason] = useState<(typeof REASONS)[number]["id"]>("lost_email");
  const [state, action, pending] = useActionState(requestRecovery, null);

  if (state?.ok) {
    return (
      <div className="anim-rise mt-8 rounded-card bg-cobalt-tint p-4">
        <p className="text-[15px] font-medium text-cobalt">request sent.</p>
        <p className="t-small mt-1 text-cobalt/80">a person on our team writes to you within a day. {reason === "compromised" ? "we're locking the account now." : ""}</p>
        <Link href="/welcome" className="t-small mt-3 block text-cobalt underline">back to start</Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6">
      <div className="space-y-2.5" role="radiogroup">
        {REASONS.map((r) => (
          <label key={r.id} className={clsx("flex cursor-pointer items-center gap-3 rounded-card border p-4", reason === r.id ? "border-cobalt ring-1 ring-cobalt" : "border-line")}>
            <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} className="sr-only" />
            <div className="flex-1">
              <p className="text-[14px] font-medium">{r.title}</p>
              <p className="t-label text-grey">{r.sub}</p>
            </div>
            {reason === r.id && <span className="grid size-5 place-items-center rounded-full bg-cobalt text-white"><IconCheck size={12} /></span>}
          </label>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {reason !== "lost_email" && (
          <div>
            <label className="t-label text-grey" htmlFor="oldEmail">the email on your account</label>
            <input id="oldEmail" name="oldEmail" type="email" className={clsx(input, "mt-1.5")} />
          </div>
        )}
        <div>
          <label className="t-label text-grey" htmlFor="newEmail">{reason === "lost_email" ? "new email you can reach" : "where we can reach you"}</label>
          <input id="newEmail" name="newEmail" type="email" required className={clsx(input, "mt-1.5")} />
        </div>
        {reason !== "no_code" && (
          <div>
            <label className="t-label text-grey" htmlFor="project">one project you&apos;re in</label>
            <input id="project" name="project" maxLength={80} className={clsx(input, "mt-1.5 bg-fog")} />
          </div>
        )}
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      </div>
      {state?.error && <p className="t-small mt-3 text-red">{state.error}</p>}
      <Button type="submit" className="mt-8" disabled={pending}>{pending ? "sending…" : "send request"}</Button>
    </form>
  );
}

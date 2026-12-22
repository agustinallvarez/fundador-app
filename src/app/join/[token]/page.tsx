import type { ReactNode } from "react";
import Link from "next/link";
import { getInvite } from "@/lib/waitlist/invites";
import { Label } from "@/components/ui/bits";
import { Phi } from "@/components/ui/phi";
import { Button, ButtonLink } from "@/components/ui/button";
import { backInLine, claim } from "./actions";

export const metadata = { title: "your wave is open" };

const pad3 = (n: number) => String(n).padStart(3, "0");

// Figma 21 · the invite link from the waitlist email. 48 h to claim, founding 100 activation, missed wave.
// Public route (see proxy.ts): claiming asks you to sign in first.
export default async function Join({ params, searchParams }: PageProps<"/join/[token]">) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const invite = await getInvite(token);

  const shell = (children: ReactNode, color = "#2433ff") => (
    <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-6 pb-8 lg:justify-center lg:pb-16">
      <div className="flex justify-center pt-10 lg:pt-0"><Phi size={160} color={color} /></div>
      {children}
    </div>
  );

  if (invite.state === "open") {
    return shell(
      <>
        <Label tone="cobalt" className="mt-6">wave {invite.wave} · season i</Label>
        <h1 className="t-display mt-1">your wave is open.</h1>
        <p className="t-body mt-3 text-grey">your spot is held for {invite.hoursLeft} more hours. claim it, pick your plan later, and start on an idea monday.</p>
        {invite.founding && invite.foundingNumber && (
          <div className="mt-6 rounded-card bg-cobalt p-4 text-white">
            <Label tone="white">founding 100</Label>
            <p className="mt-1 text-[22px] font-medium tracking-tight">you&apos;re #{pad3(invite.foundingNumber)}</p>
            <p className="t-small mt-1 text-white/80">3 months of builder free, then founder at half price, for life.</p>
          </div>
        )}
        {invite.idea && <p className="t-small mt-4 rounded-card border border-line p-4">your idea goes live with you: <span className="font-medium">{invite.idea}</span></p>}
        <form action={claim.bind(null, token)} className="mt-8">
          <Button type="submit">claim my spot</Button>
        </form>
        <p className="t-label mt-3 text-center text-grey">sent to {invite.email}</p>
      </>,
    );
  }

  if (invite.state === "expired") {
    return shell(
      <>
        <Label className="mt-6">wave {invite.wave} closed</Label>
        <h1 className="t-display mt-1">{sp.requeued ? "you're back in line." : "you missed this wave."}</h1>
        <p className="t-body mt-3 text-grey">
          {sp.requeued ? "you keep your place near the front. we'll email you when the next wave opens." : "invites last 48 hours so teams fill fast. you can go first in the next one."}
        </p>
        {!sp.requeued && (
          <form action={backInLine.bind(null, token)} className="mt-8">
            <Button type="submit" variant="dark">put me in the next wave</Button>
          </form>
        )}
      </>,
      "#6b6b73",
    );
  }

  if (invite.state === "claimed") {
    return shell(
      <>
        <Label tone="cobalt" className="mt-6">{invite.founding && invite.foundingNumber ? `founding 100 · #${pad3(invite.foundingNumber)}` : "claimed"}</Label>
        <h1 className="t-display mt-1">you&apos;re in.</h1>
        <p className="t-body mt-3 text-grey">this invite is already yours.</p>
        <ButtonLink href="/discover" className="mt-8">open fundador</ButtonLink>
      </>,
    );
  }

  return shell(
    <>
      <h1 className="t-title mt-6">this link doesn&apos;t work.</h1>
      <p className="t-body mt-3 text-grey">it may be old or mistyped. join the waitlist and we&apos;ll send you a fresh one when your wave opens.</p>
      <Link href="/welcome" className="t-small mt-8 text-cobalt">go to fundador</Link>
    </>,
    "#6b6b73",
  );
}

import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Avatar, Label } from "@/components/ui/bits";
import { Phi } from "@/components/ui/phi";
import { ButtonLink } from "@/components/ui/button";
import { CopyLink } from "./copy-link";

export const metadata = { title: "you're on the list" };

// Figma 21.01 / 21.02 · position, founding 100 status, one action: invite.
export default async function Waitlist() {
  const w = await db.waitlist();
  if (!w) redirect("/welcome");
  // same link the web hands out (see /api/waitlist), shown without https://
  const share = `${process.env.WAITLIST_SHARE_BASE ?? "https://thefundador.com/?ref="}${w.refCode}`.replace(/^https?:\/\//, "");
  return (
    <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col px-6 pb-8">
      <div className="flex justify-center pt-8"><Phi size={140} /></div>
      <Label tone="cobalt" className="mt-4">waitlist · fundador</Label>
      <h1 className="t-title mt-1">you&apos;re #{w.position} in line.</h1>
      <p className="t-small mt-2 text-grey">we open in waves so every team fills fast. the next wave opens {w.nextWave}.</p>

      <div className="mt-5 rounded-card bg-cobalt-tint p-4">
        <Label tone="cobalt">founding 100</Label>
        <p className="mt-1 text-[15px] font-medium">you&apos;re {Math.max(0, w.position - 100)} spots away.</p>
        <div className="mt-3 flex gap-1">{Array.from({ length: 8 }).map((_, i) => <span key={i} className={`h-[3px] flex-1 rounded-full ${i < 4 ? "bg-cobalt" : "bg-cobalt/20"}`} />)}</div>
        <p className="t-label mt-2 text-cobalt">{w.foundingSpotsLeft} founding spots left</p>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[[w.stats.people, "people in line"], [w.stats.ideas, "ideas waiting"], [w.stats.seasonStart, "season i"]].map(([n, l]) => (
          <div key={String(l)}><p className="text-[24px] font-medium tracking-tight">{n}</p><p className="t-label text-grey">{l}</p></div>
        ))}
      </div>

      <Label className="mt-8">invite 3, skip the line · +10 spots each</Label>
      <CopyLink url={share} />
      <ul className="mt-3">
        {w.invites.map((i) => (
          <li key={i.name} className="flex items-center gap-3 border-b border-line py-2.5">
            <Avatar src={["leo", "sam", "maya", "tomas", "marta"].includes(i.name) ? `/${i.name}.jpg` : null} name={i.name} size={28} />
            <div className="flex-1"><p className="text-[14px]">{i.name}</p><p className="t-label text-grey">{i.status === "idea" ? "joined · left an idea" : i.status === "joined" ? "joined" : "invited, not yet"}</p></div>
            {i.status !== "invited" && <span className="t-label text-cobalt">+10</span>}
          </li>
        ))}
      </ul>

      <ButtonLink href={`https://wa.me/?text=${encodeURIComponent(`join me on fundador: https://${share}`)}`} variant="dark" className="mt-auto">share on whatsapp</ButtonLink>
      <p className="t-label mt-3 text-center text-grey">we&apos;ll email {w.email} when it&apos;s your turn</p>
    </div>
  );
}

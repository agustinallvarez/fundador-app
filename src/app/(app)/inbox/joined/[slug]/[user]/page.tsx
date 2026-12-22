import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { equityPct } from "@/lib/plans";
import { TopBar } from "@/components/app/top-bar";
import { Avatar, AvatarStack, Chip, Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";

export const metadata = { title: "someone joined" };

const HOURS: Record<string, string> = { "3-5": "3–5h", "6-10": "6–10h", "10+": "10h+" };

// Figma 08.02 · when a spot fills, the team gets a moment: who joined, their seals, and a hello.
export default async function SomeoneJoined({ params }: PageProps<"/inbox/joined/[slug]/[user]">) {
  const { slug, user } = await params;
  const [idea, person] = await Promise.all([db.getIdea(slug), db.publicPerson(user)]);
  if (!idea || !person) notFound();
  const member = idea.members.find((m) => m.user.id === user);
  if (!member) notFound();
  const first = person.name.split(" ")[0];
  const skill = member.skill ?? person.skills[0] ?? "member";
  const owners = idea.members.length;
  const others = idea.members.filter((m) => m.user.id !== user);
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] lg:left-[232px]">
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col pb-8">
        <TopBar back="/inbox" close />
        <div className="flex flex-1 flex-col px-6">
          <Chip tone="mint" className="w-fit">{idea.title} · {skill} spot filled</Chip>
          <Avatar src={person.avatarUrl} name={person.name} size={96} className="mt-5" />
          <h1 className="t-title mt-6">{first} joined {idea.title}.</h1>
          <p className="t-body mt-2 text-grey">
            {skill}{person.city ? ` in ${person.city}` : ""}{person.hours ? `, ${HOURS[person.hours]} a week` : ""}. {idea.title} now has {owners} owners, {equityPct(owners)}% each.
          </p>

          {person.seals.length > 0 && (
            <>
              <Label className="mt-7">{first}&apos;s seals</Label>
              <div className="mt-3 flex gap-3">
                {person.seals.slice(0, 4).map((s) => (
                  <Image key={s.code} src={s.image} alt={s.label} width={64} height={64} className="size-16 rounded-[12px] object-cover" />
                ))}
              </div>
            </>
          )}

          <div className="mt-7 flex items-center gap-3">
            <AvatarStack people={others.map((m) => m.user)} size={32} />
            <span className="t-label text-grey">{others.map((m) => m.user.name.split(" ")[0]).join(", ")}</span>
          </div>

          <FundiNote className="mt-7">i&apos;ll add {first} to this week&apos;s plan with a first {skill} task. they start monday.</FundiNote>

          <ButtonLink href={`/projects/${idea.slug}/chat?hi=${encodeURIComponent(first)}`} className="mt-auto">say hi to {first}</ButtonLink>
        </div>
      </div>
    </div>
  );
}

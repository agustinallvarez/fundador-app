import Image from "next/image";
import { Avatar, Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { splitEquity } from "@/lib/projects/rules";
import { loadProject } from "../../data";

// Figma 06.05 · seal unlocked: the demo day seal lands on every owner's profile.
export default async function DemoSeal({ params }: PageProps<"/projects/[slug]/demo-day/seal">) {
  const { slug } = await params;
  const { idea } = await loadProject(slug);
  const pct = splitEquity(idea.members.length);
  return (
    <div className="min-h-dvh">
      <div className="grid h-[300px] place-items-center bg-[radial-gradient(circle_at_50%_55%,#5b6bff_0%,#9aa3ff_30%,#e9eaf2_70%)]">
        <Image src="/seals/seal_demoday.webp" alt="demo day seal" width={150} height={220} className="anim-rise drop-shadow-2xl" />
      </div>
      <div className="-mt-6 rounded-t-[24px] bg-white px-5 pb-10 pt-6 lg:px-10">
        <Label tone="cobalt">seal unlocked · demo day</Label>
        <h1 className="t-title mt-1">{idea.title} is live.</h1>
        <p className="t-small mt-2 text-grey">{idea.season?.name} complete. {idea.members.length} owners, {pct}% each. this seal is now on all {idea.members.length} profiles.</p>
        <div className="mt-5 flex items-center gap-3">
          <div className="flex">{idea.members.map((m, i) => <Avatar key={m.user.id} src={m.user.avatarUrl} name={m.user.name} size={40} ring className={i ? "-ml-2" : ""} />)}</div>
          <span className="t-label text-grey">+1 seal each</span>
        </div>
        <div className="mt-8 space-y-2">
          <ButtonLink href="/profile">add to my profile</ButtonLink>
          <ButtonLink href={`/projects/${slug}/next`} variant="secondary">what&apos;s next for {idea.title}?</ButtonLink>
        </div>
      </div>
    </div>
  );
}

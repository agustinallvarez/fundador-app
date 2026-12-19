import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { TopBar } from "@/components/app/top-bar";
import { AvatarStack, Label } from "@/components/ui/bits";
import { ShareSeal } from "./share";

export const metadata = { title: "seal" };

// Figma 07.03 · every seal has a serial, the project it came from and the people who earned it with you.
export default async function SealDetail({ params, searchParams }: PageProps<"/profile/seals/[code]">) {
  const { code } = await params;
  const fromProfile = (await searchParams).from === "profile";
  const viewer = (await db.viewer())!;
  const seal = await db.sealDetail(viewer.id, code);
  if (!seal) notFound();
  const when = new Date(seal.earnedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toLowerCase();
  return (
    <div>
      <TopBar back={fromProfile ? "/profile" : "/profile/seals"} title="seal" />
      <div className="anim-rise px-6 pb-10 text-center lg:px-10">
        <Image src={seal.image} alt={seal.label} width={200} height={200} className="mx-auto size-[200px] rounded-[24px] object-cover" priority />
        {seal.serial && <p className="t-label mt-4 text-grey">{seal.serial}</p>}
        <h1 className="t-h2 mt-1">{seal.label}{seal.ideaTitle ? ` · ${seal.ideaTitle}` : ""}</h1>
        <p className="t-small mt-1 text-grey">earned {seal.ideaTitle ? `with ${seal.ideaTitle} ` : ""}on {when}</p>

        <div className="mt-6 border-t border-line pt-4 text-left">
          {seal.together.length > 0 && (
            <>
              <Label>earned together</Label>
              <div className="mt-2"><AvatarStack people={seal.together} size={32} /></div>
            </>
          )}
          <div className={seal.together.length ? "mt-5 border-t border-line pt-4" : ""}>
            <Label>how it&apos;s earned</Label>
            <p className="t-small mt-1">{seal.how}</p>
          </div>
        </div>
        <ShareSeal title={`${seal.label} · fundador`} />
      </div>
    </div>
  );
}

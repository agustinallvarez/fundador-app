import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/data";
import { sealInfo } from "@/lib/seals";
import { TopBar } from "@/components/app/top-bar";
import { Label } from "@/components/ui/bits";

export const metadata = { title: "seals" };

// Figma 07.02 · earned seals in holo, locked ones as a blind emboss with how to earn them.
export default async function Seals() {
  const viewer = (await db.viewer())!;
  const { earned, locked } = await db.seals(viewer.id);
  const total = earned.length + locked.length;
  return (
    <div>
      <TopBar back="/profile" title="seals" />
      <div className="px-5 pb-10 lg:px-10">
        <Label>{earned.length} of {total} earned</Label>
        <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-6 lg:grid-cols-6 lg:gap-x-5 xl:grid-cols-8">
          {earned.map((s) => (
            <Link key={s.code} href={`/profile/seals/${s.code}`} className="text-left">
              <Image src={s.image} alt={s.label} width={120} height={120} className="aspect-square w-full rounded-[16px] object-cover transition-transform hover:scale-[1.03]" />
              <p className="t-label mt-2">{s.label}</p>
            </Link>
          ))}
          {locked.map((s) => (
            <div key={s.code} className="text-left" title={sealInfo(s.code).how}>
              <div className="relative">
                <Image src={s.image} alt="" width={120} height={120} className="aspect-square w-full rounded-[16px] object-cover opacity-25 blur-[1px] grayscale" />
                <span className="absolute inset-0 grid place-items-center text-grey" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                </span>
              </div>
              <p className="t-label mt-2 text-grey">{s.label}</p>
              <p className="t-label text-grey/70">{sealInfo(s.code).how}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

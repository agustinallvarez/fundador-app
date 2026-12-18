import Link from "next/link";
import { Phi } from "@/components/ui/phi";

export const metadata = { title: "not yet. but soon." };

const ACADEMY = process.env.NEXT_PUBLIC_ACADEMY_URL ?? "https://www.skool.com/";

// Figma 12.05 · no account is created. 13–17 get a link to the academy on skool.
export default function UnderEighteen() {
  return (
    <div className="flex min-h-dvh flex-col bg-night px-6 pb-8 pt-16 text-white">
      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col">
        <div className="flex flex-1 items-center justify-center"><Phi size={240} color="#4be3a1" dots={1000} /></div>
        <h1 className="text-[30px] font-medium leading-none tracking-[-0.04em]">not yet. but soon.</h1>
        <p className="t-body mt-3 text-white/75">the fundador hub is for 18+. if you&apos;re 13 to 17, the academy teaches you to design and code with ai, with people your age.</p>
        <span className="t-label mt-5 w-fit rounded-pill bg-night2 px-2.5 py-1 text-white/70">academy · ages 13–17 · on skool</span>
        <a href={ACADEMY} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-pill bg-mint text-[15px] font-medium text-ink">see the academy</a>
        <Link href="/welcome" className="mt-3 h-11 py-3 text-center text-[15px] text-white/80">back</Link>
      </div>
    </div>
  );
}

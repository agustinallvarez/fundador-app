import Link from "next/link";
import { Phi } from "@/components/ui/phi";
import { ButtonLink } from "@/components/ui/button";

// Figma 01.02 · the web promise in one screen.
export default function Welcome() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col overflow-x-clip px-6 pb-8">
      <div className="-mr-16 flex justify-end pt-10"><Phi size={260} /></div>
      <h1 className="t-display mt-auto">
        join an idea.<br />
        <span className="bg-cobalt px-1.5 text-white">build a business.</span>
      </h1>
      <p className="t-body mt-4 text-grey">add your skill to an idea that needs it. every member owns an equal part, and fundi keeps the team moving all season, up to 12 weeks.</p>
      <ol className="mt-6 divide-y divide-line border-y border-line">
        {["join with your skill", "own an equal part", "launch on demo day"].map((t, i) => (
          <li key={t} className="flex gap-4 py-3 text-[14px]"><span className="t-label pt-0.5 text-cobalt">0{i + 1}</span>{t}</li>
        ))}
      </ol>
      <ButtonLink href="/signin" className="mt-8">get started</ButtonLink>
      <Link href="/signin?mode=login" className="t-small mt-4 text-center text-grey">i already have an account</Link>
    </div>
  );
}

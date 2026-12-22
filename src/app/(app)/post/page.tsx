import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { canPost } from "@/lib/plans";
import { SKILLS } from "@/lib/types";
import { postIdea } from "@/app/actions";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { Button } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";
import { Phi } from "@/components/ui/phi";

export const metadata = { title: "post your idea" };

// Figma 03 · post your idea. Founder+ only; the rest land on the paywall.
const ERRORS: Record<string, string> = {
  title: "give it a name, 2 to 40 characters.",
  pitch: "write one line, 10 to 160 characters.",
  spots: "pick 1 to 3 skills you're missing.",
  city: "keep the city under 60 characters.",
  blocked: "that can't be posted here. keep it respectful.",
};

export default async function Post({ searchParams }: PageProps<"/post">) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] ?? "check the form and try again." : null;
  const viewer = (await db.viewer())!;
  if (!canPost(viewer.plan)) redirect("/plans?for=post");
  const field = "mt-2 w-full rounded-[12px] border border-line px-4 py-3 text-[15px] outline-none focus:border-cobalt";
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,456px)] lg:gap-10 lg:px-10 lg:pt-10">
      <div className="lg:hidden"><TopBar back="/projects" title="post your idea" close /></div>
      <form action={postIdea} className="px-5 pb-10 lg:max-w-[560px] lg:px-0">
        <Label tone="cobalt" className="hidden lg:block">projects · new idea</Label>
        <h1 className="t-title lg:t-display lg:mt-1">make your idea real.</h1>
        <p className="t-small mt-2 text-grey">fundi drafts the 12-week plan, finds your team and runs it. everyone who joins owns an equal part.</p>
        <Label className="mt-6">name</Label>
        <input name="title" required maxLength={40} placeholder="harvest" className={field} />
        <Label className="mt-5">one line</Label>
        <textarea name="pitch" required minLength={10} maxLength={160} rows={2} placeholder="a marketplace for small farms to sell direct to restaurants in lisbon." className={`${field} resize-none`} />
        <Label className="mt-5">city (empty = remote)</Label>
        <input name="city" maxLength={60} placeholder="lisbon" className={field} />
        <Label className="mt-5">who are you missing? up to 3</Label>
        <div className="mt-2 flex flex-wrap gap-2">
          {SKILLS.map((s) => (
            <label key={s} className="cursor-pointer">
              <input type="checkbox" name="spots" value={s} className="peer sr-only" />
              <span className="t-label inline-flex h-8 items-center rounded-pill bg-fog px-3 text-grey peer-checked:bg-cobalt-tint peer-checked:text-cobalt">{s}</span>
            </label>
          ))}
        </div>
        {message && <p role="alert" className="t-small mt-4 text-red">{message}</p>}
        <FundiNote className="mt-6">i&apos;ll turn this into a 12-week plan and show it to people with those skills first.</FundiNote>
        <Button type="submit" className="mt-6 lg:w-auto lg:px-10">post idea</Button>
      </form>

      {/* desktop (Figma 19.01): what happens next, in fundi's black */}
      <aside className="hidden lg:block">
        <div className="sticky top-10 rounded-[20px] bg-night p-7 text-white">
          <div className="flex justify-center"><Phi size={180} color="#4be3a1" dots={900} /></div>
          <p className="t-h2 mt-4">fundi drafts your plan.</p>
          <p className="t-small mt-1 text-white/50">from your one line and the spots you need. you can edit everything.</p>
          <ul className="mt-6 space-y-2">
            {[["weeks 1–2", "brand, landing, first interviews"], ["weeks 3–8", "first customers, the core flow"], ["weeks 9–12", "payments, the numbers"], ["demo day", "show it live, online"]].map(([w, t]) => (
              <li key={w} className="rounded-[12px] bg-night2 px-4 py-3">
                <p className="t-label text-mint">{w}</p>
                <p className="t-small mt-0.5 text-white/90">{t}</p>
              </li>
            ))}
          </ul>
          <p className="t-label mt-6 text-white/40">everyone who joins owns an equal part</p>
        </div>
      </aside>
    </div>
  );
}

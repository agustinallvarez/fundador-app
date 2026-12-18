import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { canPost } from "@/lib/plans";
import { SKILLS } from "@/lib/types";
import { postIdea } from "@/app/actions";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { Button } from "@/components/ui/button";
import { FundiNote } from "@/components/ui/fundi-note";

export const metadata = { title: "post your idea" };

// Figma 03 · post your idea. Founder+ only; the rest land on the paywall.
export default async function Post() {
  const viewer = (await db.viewer())!;
  if (!canPost(viewer.plan)) redirect("/plans?for=post");
  const field = "mt-2 w-full rounded-[12px] border border-line px-4 py-3 text-[15px] outline-none focus:border-cobalt";
  return (
    <div>
      <TopBar back="/projects" title="post your idea" close />
      <form action={postIdea} className="px-5 pb-10 lg:px-10">
        <h1 className="t-title">make your idea real.</h1>
        <p className="t-small mt-2 text-grey">fundi drafts the 8 weeks, finds your team and runs it. everyone who joins owns an equal part.</p>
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
        <FundiNote className="mt-6">i&apos;ll turn this into an 8-week plan and show it to people with those skills first.</FundiNote>
        <Button type="submit" className="mt-6">post idea</Button>
      </form>
    </div>
  );
}

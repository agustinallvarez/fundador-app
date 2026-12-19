import { REPORT_REASONS } from "@/lib/projects/types";
import { Label } from "@/components/ui/bits";
import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";
import { sendReport } from "../projects/actions";

// Figma 16.02 · report a person, idea or message. plain reasons, optional details. we never say who reported.
export default async function Report({ searchParams }: PageProps<"/report">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const name = one(sp.name) ?? "";
  return (
    <div>
      <TopBar back={one(sp.user) ? `/people/${one(sp.user)}` : "/projects"} title={name ? `report ${name}` : "report"} close />
      <form action={sendReport} className="px-5 pb-10 lg:px-10">
        {one(sp.user) && <input type="hidden" name="targetUser" value={one(sp.user)} />}
        {one(sp.idea) && <input type="hidden" name="targetIdea" value={one(sp.idea)} />}
        {one(sp.message) && <input type="hidden" name="targetMessage" value={one(sp.message)} />}
        <input type="hidden" name="name" value={name} />
        <h1 className="t-h2">what&apos;s wrong?</h1>
        <Label className="mt-1">only our team sees this.</Label>
        <div className="mt-4 space-y-2">
          {Object.entries(REPORT_REASONS).map(([k, v], i) => (
            <label key={k} className="block cursor-pointer">
              <input type="radio" name="reason" value={k} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-pill border border-transparent bg-fog px-4 py-3 text-[14px] peer-checked:border-cobalt peer-checked:bg-cobalt-tint peer-checked:text-cobalt">{v}</span>
            </label>
          ))}
        </div>
        <textarea name="details" rows={3} maxLength={1000} placeholder="what happened (optional)" className="mt-4 w-full resize-none rounded-card bg-fog p-4 text-[14px] outline-none focus:ring-1 focus:ring-cobalt" />
        <Button type="submit" className="mt-6">send report</Button>
      </form>
    </div>
  );
}

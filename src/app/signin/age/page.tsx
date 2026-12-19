import { TopBar } from "@/components/app/top-bar";
import { Button } from "@/components/ui/button";
import { confirmAge } from "@/app/inbox-actions";

export const metadata = { title: "when were you born?" };

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const field = "h-12 w-full rounded-[12px] bg-fog px-3 text-[15px] outline-none focus:bg-white focus:ring-2 focus:ring-cobalt";

// Figma 12.04 · asked once in create account. We keep only "18+ yes/no", never the date.
export default async function Age({ searchParams }: PageProps<"/signin/age">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/onboarding";
  return (
    <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col pb-8">
      <TopBar back="/welcome" />
      <form action={confirmAge} className="flex flex-1 flex-col px-6">
        <p className="t-label text-cobalt">create account · step 1 of 4</p>
        <h1 className="t-title mt-1">when were you born?</h1>
        <p className="t-small mt-1 text-grey">fundador is for people 18 and over. we only keep whether you are 18+.</p>
        <input type="hidden" name="next" value={next} />
        <div className="mt-8 grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
          <label className="t-label text-grey">day
            <input name="day" inputMode="numeric" pattern="[0-9]*" maxLength={2} required placeholder="14" className={`${field} mt-1.5`} />
          </label>
          <label className="t-label text-grey">month
            <select name="month" required defaultValue="" className={`${field} mt-1.5`}>
              <option value="" disabled>month</option>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </label>
          <label className="t-label text-grey">year
            <input name="year" inputMode="numeric" pattern="[0-9]*" maxLength={4} required placeholder="1996" className={`${field} mt-1.5`} />
          </label>
        </div>
        {sp.error && <p className="t-small mt-3 text-red">that date doesn&apos;t exist. check it.</p>}
        <div className="mt-6 rounded-[12px] bg-fog p-3">
          <p className="t-label text-grey">why we ask</p>
          <p className="t-label mt-1 text-ink">teams share equity and sign agreements, so every member must be an adult.</p>
        </div>
        <Button type="submit" className="mt-auto">continue</Button>
      </form>
    </div>
  );
}

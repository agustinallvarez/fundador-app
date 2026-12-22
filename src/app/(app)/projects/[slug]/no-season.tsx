import Link from "next/link";
import { Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";

// Before the first season has a date (it opens when the waitlist reaches 100),
// season and demo day screens show this instead of a calendar.
export function NoSeason({ slug }: { slug: string }) {
  return (
    <div>
      <TopBar back={`/projects/${slug}`} title="season" />
      <div className="px-5 pb-10 lg:px-10">
        <Label>season i</Label>
        <h1 className="t-title mt-1">the season starts soon.</h1>
        <p className="t-small mt-2 text-grey">
          season i opens when the first 100 builders are in. from then you get 8 to 12 weeks to build, and demo day
          lands between week 12 and 16. we&apos;ll tell your team the date as soon as it&apos;s set.
        </p>
        <p className="t-small mt-4 text-grey">until then, plan the work and get to know your team.</p>
        <Link href={`/projects/${slug}`} className="mt-6 inline-block rounded-pill bg-ink px-5 py-3 text-[14px] font-medium text-white">back to the project</Link>
      </div>
    </div>
  );
}

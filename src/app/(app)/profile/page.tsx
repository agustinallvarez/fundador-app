import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/data";
import { hasPlan, PLANS } from "@/lib/plans";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { signOut } from "@/app/actions";

export const metadata = { title: "profile" };

export default async function Profile() {
  const viewer = (await db.viewer())!;
  const [{ earned, locked }, projects] = await Promise.all([db.seals(viewer.id), db.myProjects()]);
  return (
    <div>
      <TopBar back="/discover" title="profile" />
      <div className="px-5 pb-10 lg:px-10">
        <div className="flex items-center gap-4">
          <Avatar src={viewer.avatarUrl} name={viewer.name} size={72} />
          <div>
            <h1 className="t-h2">{viewer.name}</h1>
            <p className="t-label text-grey">{viewer.city} · {viewer.hours} h a week</p>
            <div className="mt-2 flex gap-1.5">{viewer.skills.map((s) => <Chip key={s} tone="cobalt">{s}</Chip>)}</div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 rounded-card bg-fog p-4 text-center">
          <div><p className="text-[22px] font-medium">{projects.length}</p><p className="t-label text-grey">teams</p></div>
          <div><p className="text-[22px] font-medium">{earned.length}</p><p className="t-label text-grey">seals</p></div>
          <div><p className="text-[22px] font-medium">{viewer.foundingNumber ? `#${String(viewer.foundingNumber).padStart(3, "0")}` : "—"}</p><p className="t-label text-grey">founding</p></div>
        </div>

        <div className="mt-8 flex items-baseline justify-between">
          <Label>latest seals · earned, never bought</Label>
          <Link href="/profile/seals" className="t-label text-cobalt">all {earned.length + locked.length} →</Link>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-3 lg:grid-cols-6">
          {earned.slice(0, 4).map((s) => (
            <Link key={s.code} href={`/profile/seals/${s.code}`} className="text-center">
              <Image src={s.image} alt={s.label} width={96} height={96} className="mx-auto aspect-square w-full rounded-[14px] object-cover" />
              <p className="t-label mt-1.5 truncate">{s.label}</p>
            </Link>
          ))}
          {!earned.length && <p className="t-small col-span-4 text-grey">join a team to earn your first seal.</p>}
        </div>

        <Label className="mt-8">plan</Label>
        <Link href="/plans" className="mt-2 flex items-center justify-between rounded-card border border-line p-4">
          <div>
            <p className="text-[15px] font-medium">{hasPlan(viewer.plan) ? `${viewer.plan} · $${PLANS[viewer.plan].price}/mo` : "no plan"}</p>
            <p className="t-label text-grey">{viewer.trialEndsAt ? `trial ends ${new Date(viewer.trialEndsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toLowerCase()}` : "pick a plan to join a team"}</p>
          </div>
          <span className="text-cobalt">→</span>
        </Link>

        <Link href="/inbox/settings" className="mt-3 flex items-center justify-between rounded-card border border-line p-4">
          <p className="text-[15px]">notifications</p>
          <span className="text-cobalt">→</span>
        </Link>

        <form action={signOut} className="mt-8"><button className="t-small text-grey">sign out</button></form>
      </div>
    </div>
  );
}

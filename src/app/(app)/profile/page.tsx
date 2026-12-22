import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/data";
import { equityPct, hasPlan, PLANS } from "@/lib/plans";
import { seasonWeek, pad } from "@/lib/season";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { signOut } from "@/app/actions";

export const metadata = { title: "profile" };

// Mobile: Figma 07 · profile + seals. Desktop: Figma 11.04 (stats + businesses left, seals right).
export default async function Profile({ searchParams }: PageProps<"/profile">) {
  const viewer = (await db.viewer())!;
  const { saved } = await searchParams;
  const [{ earned, locked }, projects] = await Promise.all([db.seals(viewer.id), db.myProjects()]);
  return (
    <div>
      <div className="lg:hidden"><TopBar back="/discover" title="profile" /></div>
      <div className="px-5 pb-10 lg:px-10 lg:pt-12">
        <div className="flex items-center gap-4 lg:gap-7">
          <Avatar src={viewer.avatarUrl} name={viewer.name || "you"} size={72} className="lg:size-28!" />
          <div className="min-w-0 flex-1">
            {viewer.name ? <h1 className="t-h2 lg:t-display">{viewer.name}</h1> : <Link href="/profile/edit" className="t-h2 text-cobalt lg:t-display">add your name →</Link>}
            <p className="t-label text-grey lg:mt-1">{viewer.city} · {viewer.hours} h a week</p>
            <div className="mt-2 flex gap-1.5">{viewer.skills.map((s) => <Chip key={s} tone="cobalt">{s}</Chip>)}</div>
          </div>
          <Link href="/profile/edit" className="t-small inline-flex h-9 items-center rounded-pill border border-line px-4 font-medium hover:border-ink/30 lg:h-10 lg:px-6">edit</Link>
          <Link href="/settings" className="t-small hidden h-10 items-center rounded-pill border border-line px-6 font-medium hover:border-ink/30 lg:inline-flex">settings</Link>
        </div>
        {saved && <p role="status" className="t-small mt-4 rounded-[12px] bg-mint-tint px-4 py-3 text-[#12935b]">profile saved.</p>}

        <div className="lg:mt-10 lg:grid lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div>
            <div className="mt-6 grid grid-cols-3 rounded-card bg-fog p-4 text-center lg:mt-0 lg:border lg:border-line lg:bg-white lg:p-6 lg:text-left">
              <div><p className="text-[22px] font-medium lg:text-[34px] lg:tracking-tight">{projects.length}</p><p className="t-label text-grey">teams</p></div>
              <div><p className="text-[22px] font-medium text-cobalt lg:text-[34px] lg:tracking-tight">{earned.length}</p><p className="t-label text-grey">seals</p></div>
              <div><p className="text-[22px] font-medium lg:text-[34px] lg:tracking-tight">{viewer.foundingNumber ? `#${String(viewer.foundingNumber).padStart(3, "0")}` : "—"}</p><p className="t-label text-grey">founding</p></div>
            </div>

            {projects.length > 0 && (
              <div className="mt-6 rounded-card lg:mt-4 lg:border lg:border-line lg:p-6">
                <Label>businesses</Label>
                <ul className="mt-2">
                  {projects.map((p) => {
                    const me = p.members.find((m) => m.user.id === viewer.id);
                    const role = me?.role === "idea" ? "idea" : me?.skill ?? "";
                    const week = seasonWeek(p.season);
                    return (
                      <li key={p.id}>
                        <Link href={`/projects/${p.slug}`} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                          <Avatar src={p.owner.avatarUrl} name={p.owner.name} size={36} />
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-medium">{p.title}</p>
                            <p className="t-label text-grey">{role} · {equityPct(p.members.length)}% · {p.status === "launched" ? "live" : `week ${pad(Math.max(1, week))}`}</p>
                          </div>
                          <span className="t-label text-grey">{p.season?.name}</span>
                          <span className="text-grey">›</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <Label className="mt-8 lg:mt-6">plan</Label>
            <Link href="/billing" className="mt-2 flex items-center justify-between rounded-card border border-line p-4">
              <div>
                <p className="text-[15px] font-medium">{hasPlan(viewer.plan) ? `${viewer.plan} · $${PLANS[viewer.plan].price}/mo` : "no plan"}</p>
                <p className="t-label text-grey">{viewer.trialEndsAt ? `trial ends ${new Date(viewer.trialEndsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toLowerCase()}` : "pick a plan to join a team"}</p>
              </div>
              <span className="text-cobalt">→</span>
            </Link>

            <Link href="/settings?s=account" className="mt-3 flex items-center justify-between rounded-card border border-line p-4 lg:hidden"><span className="text-[15px] font-medium">account + settings</span><span className="text-grey">→</span></Link>
            <Link href="/inbox/settings" className="mt-3 flex items-center justify-between rounded-card border border-line p-4">
              <p className="text-[15px]">notifications</p>
              <span className="text-cobalt">→</span>
            </Link>

            <form action={signOut} className="mt-8 lg:mt-6"><button className="t-small text-grey">sign out</button></form>
          </div>

          <div className="lg:rounded-card lg:border lg:border-line lg:p-6">
            <div className="mt-8 flex items-baseline justify-between lg:mt-0">
              <Label>seals · {earned.length} of {earned.length + locked.length} · earned, never bought</Label>
              <Link href="/profile/seals" className="t-label text-cobalt">all →</Link>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3 lg:mt-5 lg:grid-cols-4 lg:gap-5 xl:grid-cols-5">
              {earned.map((s) => (
                <Link key={s.code} href={`/profile/seals/${s.code}?from=profile`} className="text-center">
                  <Image src={s.image} alt={s.label} width={150} height={150} className="mx-auto aspect-square w-full rounded-[14px] object-cover" />
                  <p className="t-label mt-1.5">{s.label}</p>
                  {s.ideaTitle && <p className="t-label text-grey">{s.ideaTitle}</p>}
                </Link>
              ))}
              {locked.slice(0, Math.max(0, 6 - earned.length) + 2).map((s) => (
                <div key={s.code} className="text-center opacity-35 grayscale">
                  <Image src={s.image} alt="" width={150} height={150} className="mx-auto aspect-square w-full rounded-[14px] object-cover" />
                  <p className="t-label mt-1.5 text-grey">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

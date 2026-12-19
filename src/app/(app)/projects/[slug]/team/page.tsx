import { SITE_URL } from "@/lib/env";
import Link from "next/link";
import { db } from "@/lib/data";
import { Avatar, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { Menu, type MenuItem } from "@/components/app/menu";
import { SKILLS } from "@/lib/types";
import { CopyInvite } from "./copy-invite";
import { RoleButton } from "./role-button";
import { loadProject } from "../data";

// Figma 14.02 · manage team: roles, parts and the invite link. Only the leader sees "remove".
export default async function Team({ params, searchParams }: PageProps<"/projects/[slug]/team">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea, viewer, leader } = await loadProject(slug);
  const team = await db.team(idea.id);
  const base = `/projects/${slug}`;
  const open = idea.spots.filter((s) => !s.filledBy);
  const items = (userId: string, name: string): MenuItem[] => [
    { label: "message", href: `${base}/chat` },
    ...(leader ? [{ label: "change role", href: `${base}/team?role=${userId}` }, { label: "remove from team", href: `${base}/team/remove/${userId}`, danger: true }] : []),
    { label: `report ${name}`, href: `/report?user=${userId}&name=${encodeURIComponent(name)}`, danger: true },
    { label: "block", href: `/people/${userId}/block`, danger: true },
  ];
  return (
    <div>
      <TopBar back={base} title={`team · ${idea.title}`} right={leader ? <Menu items={[{ label: "edit idea", href: `${base}/edit` }, { label: "who wants to join", href: `${base}/team/requests` }, { label: "pause or close", href: `${base}/pause`, danger: true }]} /> : undefined} />
      <div className="px-5 pb-10 lg:px-10">
        {sp.edited && <p className="anim-rise t-small mb-4 rounded-card bg-mint-tint px-4 py-3 text-[#0d6b43]">saved. the team sees an “edited” tag.</p>}
        {typeof sp.role === "string" && leader && <RolePicker slug={slug} userId={sp.role} />}
        {team.members.map((m) => (
          <div key={m.user.id} className="flex items-center gap-3 border-b border-line py-3">
            <Link href={m.user.id === viewer.id ? "/profile" : `/people/${m.user.id}`}><Avatar src={m.user.avatarUrl} name={m.user.name} size={36} /></Link>
            <div className="flex-1">
              <p className="text-[14px]">{m.user.name}</p>
              <p className="t-label text-grey">{m.role === "idea" ? "idea" : m.skill === "development" ? "dev" : m.skill}{m.user.id === viewer.id ? " · you" : ""} · {m.equityPct}%</p>
            </div>
            {m.role === "idea" ? <span className="t-label pr-3 text-grey">leader</span> : m.user.id !== viewer.id ? <Menu items={items(m.user.id, m.user.name)} /> : null}
          </div>
        ))}
        {open.map((s) => (
          <Link key={s.id} href={leader ? `${base}/team/spot` : `/discover/${slug}`} className="flex items-center gap-3 border-b border-line py-3">
            <span className="size-9 rounded-full border border-dashed border-cobalt" />
            <div className="flex-1"><p className="text-[14px] text-cobalt">{s.skill} spot open</p><p className="t-label text-grey">{leader ? "see who fits →" : "in discover"}</p></div>
          </Link>
        ))}
        {team.departed.length > 0 && (
          <>
            <Label className="mt-6">left the team</Label>
            {team.departed.map((d) => (
              <div key={d.user.id + d.leftAt} className="flex items-center gap-3 border-b border-line py-3 opacity-70">
                <Avatar src={d.user.avatarUrl} name={d.user.name} size={28} />
                <p className="flex-1 text-[13px]">{d.user.name}</p>
                <span className="t-label text-grey">keeps {d.vestedPct}% · {d.vestedWeeks}/12 wks</span>
              </div>
            ))}
          </>
        )}
        <div className="mt-6 rounded-card bg-fog p-4">
          <Label>invite link</Label>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="break-all text-[15px]">{SITE_URL.replace(/^https?:\/\//, "")}/j/{team.inviteCode}</p>
            {!team.full && <CopyInvite code={team.inviteCode} />}
          </div>
          <Label className="mt-1">{team.full ? "full team · link paused" : `${open.length} spot${open.length === 1 ? "" : "s"} open`}</Label>
        </div>
        {team.full && <Link href={`${base}/team/full`} className="t-small mt-4 block text-cobalt">full team · see the moment →</Link>}
        {!leader && <Link href={`${base}/problem`} className="t-small mt-6 block text-grey">something&apos;s off in {idea.title}?</Link>}
      </div>
    </div>
  );
}

function RolePicker({ slug, userId }: { slug: string; userId: string }) {
  return (
    <div className="mb-4 rounded-card border border-line p-4">
      <Label>change role</Label>
      <div className="mt-2 flex flex-wrap gap-2">
        {SKILLS.map((s) => <RoleButton key={s} slug={slug} userId={userId} skill={s} />)}
      </div>
    </div>
  );
}

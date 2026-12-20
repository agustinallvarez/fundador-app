import Link from "next/link";
import { hasPlan } from "@/lib/plans";
import { ago, pad } from "@/lib/season";
import { isDemo } from "@/lib/env";
import { fundiDb } from "@/lib/fundi/store";
import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { FundiMini } from "@/components/ui/fundi-mark";
import { FundiFigure } from "@/components/ui/fundi-figure";
import type { FundiEvent } from "@/lib/types";
import { FundiAction } from "./action";
import { DemoControls } from "./demo-controls";
import { loadFundi } from "./data";

export const metadata = { title: "fundi" };

// Fundi lives in black. Green = waiting on you. (Figma 02 · 05.01, 18.02–18.04)
export default async function Fundi({ searchParams }: PageProps<"/fundi">) {
  const { team } = (await searchParams) as { team?: string };
  const { viewer, project, access, week, isLeader, projects } = await loadFundi(team);

  if (!hasPlan(viewer.plan)) return <Locked />;
  if (!project) {
    return (
      <div className="dark-surface min-h-dvh px-5 pt-6 lg:px-10 lg:pt-10 lg:[&>*]:max-w-[520px]">
        <h1 className="t-title">fundi</h1>
        <div className="flex justify-center py-6"><FundiFigure state="forming" size={220} /></div>
        <p className="t-h2">fundi comes with the project.</p>
        <p className="t-small mt-2 text-white/60">join a team and i&apos;ll plan your week, remind you before things slip and write the friday recap.</p>
        <ButtonLink href="/discover" variant="mint" className="mt-8">find a team</ButtonLink>
      </div>
    );
  }
  if (access.level === "paused") return <Paused leader={project.leader.name} title={project.idea.title} slug={project.idea.slug} />;

  const events = await fundiDb.feed(project.idea.id);
  const pending = events.filter((e) => e.needsAction);
  const history = events.filter((e) => !e.needsAction).slice(0, 12);
  const q = `?team=${project.idea.slug}`;

  const side = (
    <>
      {(() => {
        // fundi tracks, it doesn't chat: the week's progress is the call to action
        const all = project.tasks.filter((t) => t.week === week && t.status !== "moved");
        const list = access.level === "full" ? all : all.filter((t) => t.owner?.id === viewer.id);
        const done = list.filter((t) => t.status === "done").length;
        return (
          <Link href={`/projects/${project.idea.slug}/tasks${access.level === "full" ? "" : "?tab=mine"}`} className="press group mt-6 block rounded-card bg-night2 p-4 hover:bg-[#232329]">
            <div className="flex items-center justify-between">
              <p className="t-label text-mint">{access.level === "full" ? "team" : "your tasks"} · week {pad(week)}</p>
              <p className="t-label text-white/50">{done} of {list.length} done</p>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="bar-fill h-full rounded-full bg-mint shadow-[0_0_12px_rgba(75,227,161,.5)]" style={{ width: `${list.length ? Math.round((100 * done) / list.length) : 0}%` }} /></div>
          </Link>
        );
      })()}

      <div className="mt-6 grid grid-cols-2 gap-2">
        <Link href={`/fundi/roadmap/${project.idea.slug}`} className="press rounded-card border border-white/10 p-3 hover:border-white/25 hover:bg-white/[.03]">
          <p className="t-label text-mint">{project.roadmap ? `${project.roadmap.weeks}-week plan` : "12-week plan"}</p>
          <p className="t-small mt-1 text-white/70">{project.roadmap?.milestones.find((m) => m.week === week)?.title ?? (isLeader ? "draft it with fundi" : "not drafted yet")}</p>
        </Link>
        <Link href={`/fundi/settings/${project.idea.slug}`} className="press rounded-card border border-white/10 p-3 hover:border-white/25 hover:bg-white/[.03]">
          <p className="t-label text-white/50">settings</p>
          <p className="t-small mt-1 text-white/70">monday plan, recap, check-ins</p>
        </Link>
      </div>

      {access.level === "basic" && (
        <div className="mt-3 rounded-card border border-white/10 p-4">
          <p className="flex items-center justify-between text-[14px]">your own fundi <Link href="/plans?for=fundi" className="t-label rounded-pill bg-mint px-2.5 py-1 text-ink">see founder</Link></p>
          <p className="t-small mt-1 text-white/55">fundi for your own idea: drafts the 12-week plan and runs the team. on founder.</p>
        </div>
      )}

    </>
  );

  return (
    <div className="dark-surface min-h-dvh px-5 pt-6 lg:grid lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-6 lg:px-10 lg:pt-10">
      {/* desktop (Figma 11.03): feed on the left; fundi, the week and the plan on the right */}
      <div className="min-w-0">
      <div className="flex items-start justify-between">
        <div>
          <Label tone="mint">{project.idea.title} · week {pad(week)}</Label>
          <h1 className="t-title mt-1">fundi</h1>
          {access.level === "full" && access.via && <p className="t-label mt-2 w-fit rounded-[6px] bg-night2 px-2 py-1 text-white/70">via {access.via}</p>}
          {access.level === "basic" && <p className="t-label mt-2 w-fit rounded-[6px] bg-night2 px-2 py-1 text-white/70">basic · your tasks, check-ins, reminders</p>}
        </div>
        <FundiFigure state={pending.length ? "thinking" : "ready"} size={120} className="-mr-3 -mt-3 lg:hidden" />
      </div>

      {projects.length > 1 && (
        <nav className="mt-3 flex gap-2 overflow-x-auto">
          {projects.map((p) => (
            <Link key={p.id} href={`/fundi?team=${p.slug}`} scroll={false} className={`press t-label shrink-0 rounded-pill px-3 py-1.5 ${p.id === project.idea.id ? "bg-mint text-ink" : "bg-night2 text-white/70 hover:bg-[#26262c] hover:text-white"}`}>{p.title}</Link>
          ))}
        </nav>
      )}

      <div className="stagger mt-4 space-y-2.5">
        {pending.map((e) => <Pending key={e.id} e={e} />)}
        {!pending.length && <p className="t-small rounded-card bg-night2 p-4 text-white/70">nothing needs you right now. i&apos;ll ping you if something slips.</p>}
        {history.map((e) => (
          <Link key={e.id} href={e.kind === "recap" ? `/fundi/recap/${e.id}` : "#"} className={`block rounded-card bg-night2/60 p-4 transition-colors ${e.kind === "recap" ? "hover:bg-night2" : "pointer-events-none"}`}>
            <p className="t-label text-white/40">{ago(e.createdAt)} · {e.title}</p>
            <p className="t-small mt-1.5 text-white/85">{e.body}</p>
          </Link>
        ))}
      </div>

      <div className="lg:hidden">{side}</div>

      {isDemo && <DemoControls />}
      <div className="h-6" />
      </div>

      {/* desktop: fundi, what it does, the week and the plan stay in view next to the feed */}
      <aside className="hidden min-w-0 lg:block">
        <div className="lg:sticky lg:top-10 lg:max-w-[420px]">
          <div className="flex items-center gap-4">
            <FundiFigure state={pending.length ? "thinking" : "ready"} size={120} />
            <div>
              <p className="t-label text-mint">{pending.length ? `${pending.length} thing${pending.length > 1 ? "s" : ""} need you` : "all on track"}</p>
              <p className="t-small mt-1 text-white/60">your team&apos;s project manager. it plans, reminds and follows up. you approve every change.</p>
            </div>
          </div>
          <ul className="mt-5 space-y-2 rounded-card border border-white/10 p-4 text-[13px] text-white/75">
            <li><span className="t-label mr-2 text-mint">mon</span>drafts the week: 2–3 tasks per person</li>
            <li><span className="t-label mr-2 text-mint">daily</span>reminds before things are due, follows up when they slip</li>
            <li><span className="t-label mr-2 text-mint">fri</span>check-in, then a short recap for the team</li>
          </ul>
          {side}
        </div>
      </aside>
    </div>
  );
}

function Pending({ e }: { e: FundiEvent }) {
  const detail = e.kind === "plan" ? { href: `/fundi/plan/${e.id}`, cta: "review plan" } : e.kind === "slip" ? { href: `/fundi/slip/${e.id}`, cta: "see options" } : null;
  return (
    <div className="fundi-edge rounded-card bg-night2 p-4 ring-1 ring-mint/15">
      <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> needs you · {e.title}</p>
      <p className="t-body mt-2">{e.body}</p>
      {detail ? (
        <Link href={detail.href} transitionTypes={["nav-forward"]} className="press group mt-4 inline-flex h-10 items-center gap-1.5 rounded-pill bg-mint px-5 text-[14px] font-medium text-ink hover:bg-[#3fd894] hover:shadow-[0_8px_22px_-8px_rgba(75,227,161,.65)]">{detail.cta} <span className="nudge">→</span></Link>
      ) : (
        <FundiAction event={e} />
      )}
    </div>
  );
}

function Locked() {
  return (
    <div className="dark-surface min-h-dvh px-5 pt-6 lg:px-10">
      <h1 className="t-title">fundi</h1>
      <div className="flex justify-center py-6"><FundiFigure state="forming" size={240} /></div>
      <Label tone="mint">how fundi works in a team</Label>
      <p className="t-title mt-2">fundi comes with the project.</p>
      <div className="mt-5 space-y-2">
        {[
          ["leader on founder or studio", "full fundi pm for everyone in that project"],
          ["you're on builder", "fundi basic: your tasks, check-ins and reminders"],
          ["you want to post an idea", "move to founder: fundi drafts the 12 weeks and runs the team"],
        ].map(([t, b]) => (
          <div key={t} className="rounded-card bg-night2 p-3.5"><p className="text-[14px]">{t}</p><p className="t-small mt-0.5 text-white/55">{b}</p></div>
        ))}
      </div>
      <ButtonLink href="/plans?for=fundi" variant="mint" className="mt-8">start 7 days free</ButtonLink>
    </div>
  );
}

function Paused({ leader, title, slug }: { leader: string; title: string; slug: string }) {
  const first = leader.split(" ")[0];
  return (
    <div className="dark-surface flex min-h-dvh flex-col px-5 pt-6 lg:px-10">
      <Label tone="mint">{title} · {first}&apos;s plan ended</Label>
      <h1 className="t-title mt-1">fundi is paused in {title}.</h1>
      <p className="t-small mt-2 text-white/60">tasks, plan and chat stay. the full fundi pm stops; each member keeps fundi basic from builder.</p>
      <div className="mt-5 rounded-card bg-night2 p-4">
        <p className="t-label text-mint">still working</p>
        <ul className="t-small mt-2 space-y-1.5 text-white/85"><li>tasks and the 12-week plan</li><li>team chat and files</li><li>your parts and seals</li></ul>
      </div>
      <div className="mt-auto space-y-2 pb-6 pt-10">
        <ButtonLink href={`/plans?for=fundi&idea=${slug}`} variant="mint">bring fundi back · lead {title}&apos;s plan</ButtonLink>
        <Link href={`/projects/${slug}/chat`} className="block py-3 text-center text-[15px]">ask {first}</Link>
        {isDemo && <DemoControls />}
      </div>
    </div>
  );
}

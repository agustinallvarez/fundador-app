import Link from "next/link";
import { db } from "@/lib/data";
import { daysToDemoDay, demoDayPassed, pad, shortDate, weekLabel } from "@/lib/season";
import { Label, ProgressAvatar, WeekBar } from "@/components/ui/bits";
import { T } from "@/components/app/route-transition";
import { FundiNote } from "@/components/ui/fundi-note";
import { TopBar } from "@/components/app/top-bar";
import { TaskRow } from "@/components/app/task-row";
import { Menu } from "@/components/app/menu";
import { ResumeButton } from "./resume-button";
import { loadProject } from "./data";
import { WeekDesktop } from "./week-desktop";
import { OwnerIdea, isRunning, setupState } from "@/components/app/idea-setup";
import { LocalTime } from "@/components/app/local-time";
import { isPast } from "./meetings/bits";

// Figma 04.02 · the project home: week, who is on track, your tasks first.
export default async function ProjectWeek({ params, searchParams }: PageProps<"/projects/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { idea, viewer, week, tasks, leader, paused } = await loadProject(slug);
  const base = `/projects/${slug}`;
  const thisWeek = tasks.filter((t) => t.week === week);
  const mine = thisWeek.filter((t) => t.owner?.id === viewer.id);
  const [feed, meetings] = await Promise.all([db.fundiFeed(), db.meetings(idea.id)]);
  const fundi = feed.find((e) => e.ideaId === idea.id);
  const toAnswer = meetings.find((m) => m.status === "polling" && !m.answered.includes(viewer.id));
  const nextMeeting = meetings.filter((m) => m.status === "confirmed" && !isPast(m)).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!))[0];
  const closed = idea.status === "archived";
  const after = demoDayPassed(idea.season) || closed;
  const openSpots = idea.spots.filter((s) => !s.filledBy).length;

  const menu = [
    { label: "meetings", href: `${base}/meetings` },
    { label: "season + demo day", href: `${base}/season` },
    { label: "team", href: `${base}/team` },
    ...(leader
      ? [{ label: "edit idea", href: `${base}/edit` }, { label: "who wants to join", href: `${base}/team/requests` }, { label: "pause or close", href: `${base}/pause`, danger: true }]
      : [{ label: "something's off?", href: `${base}/problem` }, { label: "leave the team", href: `${base}/leave`, danger: true }]),
  ];

  const banners = (
      <>
        {paused && (
          <div className="anim-rise mb-4 flex items-center justify-between gap-3 rounded-card bg-cobalt-tint px-4 py-3">
            <p className="t-small text-cobalt">paused until {shortDate(idea.pausedUntil!)}. the season clock is stopped{idea.pauseNote ? `: “${idea.pauseNote}”` : "."}</p>
            {leader && <ResumeButton slug={slug} />}
          </div>
        )}

        {toAnswer ? (
          <Link href={`${base}/meetings/${toAnswer.id}`} transitionTypes={T.forward} className="group anim-rise mb-4 flex items-center justify-between gap-3 rounded-card bg-cobalt-tint px-4 py-3">
            <p className="t-small text-cobalt">{toAnswer.createdBy.name.split(" ")[0]} proposed <b className="font-medium">{toAnswer.title}</b> · pick the times that work for you</p>
            <span className="nudge text-cobalt">→</span>
          </Link>
        ) : nextMeeting ? (
          <Link href={`${base}/meetings/${nextMeeting.id}`} transitionTypes={T.forward} className="group anim-rise mb-4 flex items-center justify-between gap-3 rounded-card border border-line px-4 py-3">
            <p className="t-small"><span className="text-grey">next meeting · </span>{nextMeeting.title} · <LocalTime iso={nextMeeting.startsAt!} style="relative" /></p>
            <span className="nudge text-cobalt">→</span>
          </Link>
        ) : null}

        {after ? (
          <Link href={closed ? `${base}/next/closed` : `${base}/next`} className="mb-5 block rounded-card bg-night p-4 text-white">
            <Label tone="mint">{closed ? "closed" : `${idea.season?.name} · wrapped`}</Label>
            <p className="t-h2 mt-1">{closed ? `${idea.title} stopped at week ${pad(week)}.` : `${idea.title} is ready for market.`}</p>
            <p className="t-label mt-2 text-white/60">{closed ? "see what you built →" : "see the season and take it with you →"}</p>
          </Link>
        ) : null}
      </>
  );

  // Before the season starts (or while you are still alone with no tasks) there is no week to show: explain where the team stands and what's next.
  if (!after && (!isRunning(idea) || (idea.members.length < 2 && tasks.length === 0))) {
    const { roadmap, interviewDone } = await setupState(idea);
    const pill = "t-small inline-flex h-10 items-center rounded-pill px-6 font-medium";
    return (
      <div className="pb-16">
        <div className="lg:hidden"><TopBar back="/projects" title={idea.title} right={<Menu items={menu} />} /></div>
        <div className="px-5 lg:px-10 lg:pt-7">
          {banners}
          <OwnerIdea idea={idea} roadmap={roadmap} interviewDone={interviewDone} leader={leader} actions={<>
            <Link href={`${base}/chat`} className={`${pill} bg-cobalt text-white`}>team chat</Link>
            {leader && <Link href={`${base}/team`} className={`${pill} border border-line hover:border-ink/30`}>invite people</Link>}
            {leader && <Link href={`${base}/edit`} className={`${pill} border border-line hover:border-ink/30`}>edit idea</Link>}
            <span className="hidden lg:inline-flex"><Menu items={menu} /></span>
          </>} />
        </div>
      </div>
    );
  }

  return (
    <>
    <WeekDesktop idea={idea} week={week} tasks={thisWeek} fundi={fundi} menu={<Menu items={menu} />}>
      {banners}
    </WeekDesktop>
    <div className="lg:hidden">
      <TopBar back="/projects" title={idea.title} right={<div className="flex items-center"><Link href={`${base}/chat`} className="t-small px-2 text-cobalt">chat</Link><Menu items={menu} /></div>} />
      <div className="px-5 lg:px-10">
        {sp.checkin === "sent" && <p className="anim-rise t-small mb-4 rounded-card bg-mint-tint px-4 py-3 text-[#0d6b43]">check-in sent. fundi reads it and plans monday.</p>}
        {banners}

        <Label tone="cobalt">{idea.season?.name} · {weekLabel(week, idea.season)}</Label>
        <h1 className="t-title mt-1">this week</h1>
        <div className="mt-3"><WeekBar week={week} weeks={idea.season?.weeks ?? 12} /></div>

        <div className="stagger mt-5 grid grid-cols-4 gap-2 rounded-card bg-fog p-4">
          {idea.members.map((m) => {
            const t = thisWeek.filter((x) => x.owner?.id === m.user.id);
            const done = t.filter((x) => x.status === "done").length;
            const late = t.some((x) => x.late);
            return (
              <div key={m.user.id} className="flex flex-col items-center">
                <ProgressAvatar src={m.user.avatarUrl} name={m.user.name} size={40} done={done} total={t.length} late={late} />
                <span className={`t-label mt-1 ${late ? "text-red" : "text-grey"}`}>{m.user.name.split(" ")[0]} · {done}/{t.length}</span>
              </div>
            );
          })}
          {openSpots > 0 && (
            <Link href={leader ? `${base}/team/spot` : `${base}/team`} transitionTypes={T.forward} className="group flex flex-col items-center">
              <span className="m-1 grid size-10 place-items-center rounded-full border border-dashed border-cobalt text-cobalt transition-transform group-hover:scale-105">+</span>
              <span className="t-label mt-1.5 text-cobalt">open</span>
            </Link>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <Label>your tasks</Label>
          <Link href={`${base}/tasks`} transitionTypes={T.forward} className="group t-label text-cobalt">all tasks <span className="nudge">→</span></Link>
        </div>
        <div className="stagger mt-1">
          {mine.map((t) => <TaskRow key={t.id} task={t} href={`${base}/tasks?task=${t.id}`} />)}
          {!mine.length && <p className="t-small py-4 text-grey">nothing on you this week.</p>}
        </div>

        {fundi && <FundiNote className="mt-5">{fundi.body}</FundiNote>}

        <div className="mt-4 grid gap-2 lg:grid-cols-2">
          <Link href={nextMeeting ? `${base}/meetings` : `${base}/meetings/new`} transitionTypes={T.forward} className="group flex items-center justify-between gap-3 rounded-card border border-line p-4">
            <div><p className="text-[14px] font-medium">team meeting</p><p className="t-label text-grey">propose a day and a few times. everyone picks, it lands in their calendar.</p></div>
            <span className="nudge text-cobalt">→</span>
          </Link>
          <Link href={`${base}/checkin`} transitionTypes={T.forward} className="group flex items-center justify-between gap-3 rounded-card border border-line p-4">
            <div><p className="text-[14px] font-medium">friday check-in · week {pad(week)}</p><p className="t-label text-grey">2 minutes: what you finished, what&apos;s stuck. fundi uses it to plan monday.</p></div>
            <span className="nudge text-cobalt">→</span>
          </Link>
          {!after && (
            <Link href={`${base}/season`} transitionTypes={T.forward} className="group flex items-center justify-between gap-3 rounded-card border border-line p-4">
              <div><p className="text-[14px] font-medium">{idea.season ? `demo day in ${daysToDemoDay(idea.season)} days` : "demo day"}</p><p className="t-label text-grey">{idea.season ? `week ${idea.season.demoDayWeek ?? 16} · live online` : "date set when the season opens"}</p></div>
              <span className="nudge text-cobalt">→</span>
            </Link>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
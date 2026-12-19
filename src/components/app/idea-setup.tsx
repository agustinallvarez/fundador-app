import Link from "next/link";
import type { ReactNode } from "react";
import type { Idea } from "@/lib/types";
import { equityPct } from "@/lib/plans";
import { seasonWeek } from "@/lib/season";
import { fundiDb } from "@/lib/fundi/store";
import type { RoadmapPlan } from "@/lib/fundi/types";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { IconCheck } from "@/components/ui/icons";

/** A team is "running" once its season has started: from then on the project home shows the week. */
export const isRunning = (idea: Idea) => !!idea.season && seasonWeek(idea.season, new Date(), idea.pausedDays ?? 0) >= 1;

export async function setupState(idea: Idea) {
  const [project, interview] = await Promise.all([fundiDb.projectBySlug(idea.slug).catch(() => null), fundiDb.interview(idea.id).catch(() => null)]);
  return { roadmap: project?.roadmap ?? null, interviewDone: !!interview?.doneAt };
}

type Step = { title: string; body: string; done: boolean; action?: { label: string; href: string } };

/** "How it works" for an idea that hasn't started yet: what's done, what's next, one action per step. */
export function IdeaSteps({ idea, roadmap, interviewDone, leader }: { idea: Idea; roadmap: RoadmapPlan | null; interviewDone: boolean; leader: boolean }) {
  const filled = idea.spots.filter((s) => s.filledBy).length;
  const open = idea.spots.length - filled;
  const base = `/projects/${idea.slug}`;
  const planned = !!roadmap?.approvedAt;
  const steps: Step[] = [
    { title: "post the idea", body: "it's live in discover. people with the skills you asked for can see it and join.", done: true },
    {
      title: "find your team",
      body: open
        ? `${filled} of ${idea.spots.length} spots filled. still looking for ${idea.spots.filter((s) => !s.filledBy).map((s) => s.skill).join(", ")}. you get a notification when someone joins${idea.approval ? " or asks to join" : ""}.`
        : "every spot is filled. your team is ready.",
      done: open === 0,
      action: leader && open ? { label: "invite people", href: `${base}/team` } : undefined,
    },
    {
      title: "plan the 12 weeks with fundi",
      body: planned
        ? `done. ${roadmap!.milestones.length} weekly goals, from week 1 to demo day.`
        : roadmap ? "fundi drafted your plan. check it, change anything, then approve it." : "answer 5 short questions and fundi turns them into one goal per week.",
      done: planned,
      action: leader && !planned ? { label: roadmap || interviewDone ? "review the plan" : "plan with fundi", href: roadmap || interviewDone ? `/fundi/roadmap/${idea.slug}` : `/fundi/interview/${idea.slug}` } : undefined,
    },
    {
      title: "the season starts",
      body: "every monday fundi gives each person 2–3 tasks for the week. every friday you do a 2-minute check-in: what got done, what's stuck. fundi uses it to plan the next week.",
      done: isRunning(idea) && idea.members.length > 1,
    },
    { title: "demo day", body: "after 12 weeks of building, every team shows what they made, live online. then you decide together what's next.", done: false },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol className="relative">
      {steps.map((s, i) => (
        <li key={s.title} className="relative flex gap-4 pb-5 last:pb-0">
          {i < steps.length - 1 && <span className="absolute left-[11px] top-7 bottom-1 w-px bg-line" aria-hidden />}
          <span className={`relative grid size-6 shrink-0 place-items-center rounded-full border text-[11px] ${s.done ? "border-cobalt bg-cobalt text-white" : i === current ? "border-cobalt text-cobalt" : "border-line text-grey"}`}>
            {s.done ? <IconCheck size={11} /> : i + 1}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className={`text-[15px] font-medium ${!s.done && i !== current ? "text-grey" : ""}`}>{s.title}{i === current && <span className="t-label ml-2 text-cobalt">now</span>}</p>
            <p className="t-small mt-0.5 text-grey">{s.body}</p>
            {s.action && <Link href={s.action.href} className="t-small mt-2.5 inline-flex h-9 items-center rounded-pill bg-ink px-4 font-medium text-white">{s.action.label} →</Link>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Owners + open spots with the share each would hold. */
export function TeamRow({ idea, size = 52 }: { idea: Idea; size?: number }) {
  const pct = equityPct(idea.members.length + idea.spots.filter((s) => !s.filledBy).length);
  const role = (m: Idea["members"][number]) => (m.role === "idea" ? "idea" : m.skill === "development" ? "dev" : m.skill);
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4">
      {idea.members.map((m) => (
        <div key={m.user.id} style={{ minWidth: size }}>
          <Avatar src={m.user.avatarUrl} name={m.user.name || "you"} size={size} />
          <p className="t-label mt-2 whitespace-nowrap leading-snug text-ink">{m.user.name.split(" ")[0] || "you"} · {role(m)}<br />{pct}%</p>
        </div>
      ))}
      {idea.spots.filter((s) => !s.filledBy).map((s) => (
        <div key={s.id} style={{ minWidth: size }}>
          <span className="grid place-items-center rounded-full border border-dashed border-cobalt text-xl text-cobalt" style={{ width: size, height: size }}>+</span>
          <p className="t-label mt-2 whitespace-nowrap leading-snug text-cobalt">{s.skill}<br />{pct}%</p>
        </div>
      ))}
    </div>
  );
}

/** Week-by-week plan rows from fundi's roadmap. */
export function PlanList({ roadmap, compact }: { roadmap: RoadmapPlan; compact?: boolean }) {
  return (
    <ul className={compact ? "mt-3 grid gap-x-6 gap-y-1.5 lg:grid-cols-2" : "mt-3 space-y-1.5"}>
      {roadmap.milestones.map((m) => (
        <li key={m.week} className="t-small flex gap-3"><span className="t-label w-14 shrink-0 pt-0.5 text-grey">week {m.week}</span><span>{m.title}</span></li>
      ))}
    </ul>
  );
}

/** Your own idea, before the season starts: where it stands and what to do next. Used by discover and the project home. */
export function OwnerIdea({ idea, roadmap, interviewDone, leader, actions, header }: { idea: Idea; roadmap: RoadmapPlan | null; interviewDone: boolean; leader: boolean; actions?: ReactNode; header?: ReactNode }) {
  const statusLabel = idea.spots.every((s) => s.filledBy) ? "team ready" : "looking for a team";
  return (
    <div>
      {header}
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone="cobalt">{leader ? "your idea" : "your team"}</Chip>
        <Chip>{statusLabel}</Chip>
        {idea.approval && <Chip>you choose who joins</Chip>}
      </div>
      <h1 className="t-display mt-3">{idea.title}</h1>
      <p className="t-body mt-2 max-w-[640px] text-grey">{idea.pitch}</p>
      {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <section className="rounded-card border border-line p-5 lg:p-6">
          <Label>how it works · where you are</Label>
          <div className="mt-4"><IdeaSteps idea={idea} roadmap={roadmap} interviewDone={interviewDone} leader={leader} /></div>
        </section>
        <div className="space-y-6">
          <section className="rounded-card border border-line p-5 lg:p-6">
            <Label>owners · equal parts</Label>
            <p className="t-small mt-1 text-grey">everyone on the team owns the same share. it&apos;s split again each time someone joins.</p>
            <div className="mt-4"><TeamRow idea={idea} /></div>
          </section>
          <section className="rounded-card border border-line p-5 lg:p-6">
            <Label>the plan · 12 weeks</Label>
            {roadmap ? <PlanList roadmap={roadmap} /> : <p className="t-small mt-2 text-grey">no plan yet. fundi drafts it with you in two minutes{leader ? "" : " once the idea owner answers 5 questions"}.</p>}
            {leader && !roadmap && <Link href={`/fundi/interview/${idea.slug}`} className="t-small mt-3 inline-flex h-9 items-center rounded-pill bg-ink px-4 font-medium text-white">{interviewDone ? "see the plan" : "plan with fundi"} →</Link>}
            {!roadmap?.approvedAt && roadmap && <p className="t-label mt-3 text-cobalt">draft · not approved yet</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

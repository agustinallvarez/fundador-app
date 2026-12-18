import { db } from "@/lib/data";
import { fundiLevel, hasPlan } from "@/lib/plans";
import { ago, pad, seasonWeek } from "@/lib/season";
import { Label } from "@/components/ui/bits";
import { Phi } from "@/components/ui/phi";
import { ButtonLink } from "@/components/ui/button";
import { FundiMini } from "@/components/ui/fundi-mark";
import { AskFundi } from "./ask";
import { FundiAction } from "./action";

export const metadata = { title: "fundi" };

// Fundi lives in black. Green = waiting on you.
export default async function Fundi() {
  const viewer = (await db.viewer())!;
  const level = fundiLevel(viewer.plan);

  if (!hasPlan(viewer.plan)) {
    return (
      <div className="dark-surface min-h-dvh px-5 pt-6 lg:px-10 lg:pt-10 lg:[&>*]:max-w-[520px]">
        <h1 className="t-title">fundi</h1>
        <div className="flex justify-center py-6"><Phi size={240} color="#4be3a1" /></div>
        <p className="t-h2">once you join a team, i&apos;ll:</p>
        <ul className="t-small mt-3 space-y-2 text-white/80">
          {["plan your week every monday", "remind you before things slip", "write your friday recap"].map((t) => (
            <li key={t} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-mint" />{t}</li>
          ))}
        </ul>
        <ButtonLink href="/plans?for=fundi" variant="mint" className="mt-10">start 7 days free</ButtonLink>
      </div>
    );
  }

  const [events, projects] = await Promise.all([db.fundiFeed(), db.myProjects()]);
  const project = projects[0];
  const week = seasonWeek(project?.season ?? null);
  const pending = events.filter((e) => e.needsAction);
  const history = events.filter((e) => !e.needsAction);

  return (
    <div className="dark-surface min-h-dvh px-5 pt-6 lg:grid lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-6 lg:px-10 lg:pt-10">
      {/* desktop (Figma 11.03): feed on the left, the orb + ask fundi on the right */}
      <div className="min-w-0">
      <div className="flex items-start justify-between">
        <div>
          <Label tone="mint">{project ? `${project.title} · week ${pad(week)}` : "no team yet"}</Label>
          <h1 className="t-title mt-1">fundi</h1>
          {level === "basic" && <p className="t-label mt-1 text-white/40">basic · weekly plan + reminders</p>}
        </div>
        <div className="lg:hidden"><Phi size={110} color="#4be3a1" dots={700} /></div>
      </div>

      <div className="mt-2 space-y-2.5 lg:mt-6 lg:space-y-4">
        {pending.map((e) => (
          <div key={e.id} className="anim-rise rounded-card bg-night2 p-4">
            <p className="t-label flex items-center gap-1.5 text-mint"><FundiMini /> needs you · {e.title}</p>
            <p className="t-body mt-2">{e.body}</p>
            <FundiAction event={e} />
          </div>
        ))}
        {history.map((e) => (
          <div key={e.id} className="rounded-card bg-night2/60 p-4">
            <p className="t-label text-white/40">{ago(e.createdAt)} · {e.title}</p>
            <p className="t-small mt-1.5 text-white/85">{e.body}</p>
          </div>
        ))}
      </div>

      </div>

      <div className="min-w-0 lg:flex lg:flex-col">
        <div className="hidden justify-end lg:flex"><Phi size={220} color="#4be3a1" dots={1400} /></div>
        <div id="ask" className="lg:sticky lg:top-10 lg:flow-root lg:rounded-card lg:bg-night2/70 lg:px-6 lg:pb-6 lg:[&>section]:mt-6">
          {project && level === "full" && <AskFundi ideaId={project.id} ideaTitle={project.title} />}
          {project && level === "basic" && (
            <p className="t-small mt-6 rounded-card border border-white/10 p-4 text-white/60 lg:mt-0 lg:border-0 lg:p-0 lg:pt-6">ask fundi anything, plans that adapt and friday recaps come with founder.</p>
          )}
        </div>
      </div>
      <div className="h-6 lg:hidden" />
    </div>
  );
}

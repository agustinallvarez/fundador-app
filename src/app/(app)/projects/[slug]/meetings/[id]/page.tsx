import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { googleUrl, outlookUrl } from "@/lib/meetings/calendar-links";
import { FIRST_CALL_POINTS, isFirstCall, rank } from "@/lib/meetings/rules";
import { FundiNote } from "@/components/ui/fundi-note";
import { PROVIDER_LABEL } from "@/lib/meetings/types";
import { Avatar, Chip, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { LocalTime, ZoneName } from "@/components/app/local-time";
import { loadProject } from "../../data";
import { isLive, isPast } from "../bits";
import { Poll } from "./poll";
import { CancelMeeting } from "./cancel";

export default async function MeetingPage({ params, searchParams }: PageProps<"/projects/[slug]/meetings/[id]">) {
  const [{ slug, id }, sp] = await Promise.all([params, searchParams]);
  const { idea, viewer, leader } = await loadProject(slug);
  const [m, all] = await Promise.all([db.meeting(id), db.meetings(idea.id)]);
  if (!m || m.ideaId !== idea.id) notFound();
  const firstCall = m.status !== "canceled" && !isPast(m) && isFirstCall(m, all);
  const manage = m.createdBy.id === viewer.id || leader;
  const warn = typeof sp.warn === "string" ? sp.warn : null;
  const banner = sp.set ? "it's set. everyone got a notification." : sp.sent ? "sent. everyone gets a notification and picks what works." : sp.answered ? "thanks. your times are in." : null;
  const pending = idea.members.filter((p) => !m.answered.includes(p.user.id)).map((p) => p.user);

  return (
    <div className="pb-16 lg:max-w-[760px]">
      <TopBar back={`/projects/${slug}/meetings`} title={m.title} />
      <div className="px-5 lg:px-10">
        {banner && <p className="anim-rise t-small mb-4 rounded-card bg-mint-tint px-4 py-3 text-[#0d6b43]">{banner}</p>}
        {warn && <p className="anim-rise t-small mb-4 rounded-card bg-fog px-4 py-3 text-grey">{warn}</p>}

        <Label tone={m.status === "canceled" ? "red" : "cobalt"}>
          {m.status === "polling" ? "picking a time" : m.status === "canceled" ? "canceled" : isPast(m) ? "done" : "set"} · {m.durationMin} min · {PROVIDER_LABEL[m.provider].split(" · ")[0]}
        </Label>
        <h1 className="t-title mt-1 lg:t-display">{m.title}</h1>
        <p className="t-label mt-1 text-grey">proposed by {m.createdBy.name.split(" ")[0]}</p>
        {m.note && <p className="t-body mt-3 text-ink/80">{m.note}</p>}

        {m.status === "confirmed" && m.startsAt && (
          <Confirmed m={m} slug={slug} projectTitle={idea.title} people={idea.members.map((x) => x.user)} />
        )}

        {m.status === "polling" && (
          <>
            <div className="mt-6 flex items-center justify-between">
              <Label>{pending.length ? `waiting on ${pending.map((p) => p.name.split(" ")[0]).join(", ")}` : "everyone answered"}</Label>
              <span className="t-label text-grey"><ZoneName /></span>
            </div>
            <Poll slug={slug} meetingId={m.id} options={rank(m, idea.members.length).sort((a, b) => a.startsAt.localeCompare(b.startsAt))}
              mine={m.options.filter((o) => o.yes.some((p) => p.id === viewer.id)).map((o) => o.id)} answered={m.answered.includes(viewer.id)}
              manage={manage} members={idea.members.length} />
          </>
        )}

        {firstCall && (
          <FundiNote label="fundi · your first call" className="mt-6">
            <p>first time the whole team talks. cover these and you leave with a plan:</p>
            <ol className="mt-2 space-y-1.5">
              {FIRST_CALL_POINTS.map((p, i) => <li key={p} className="flex gap-2"><span className="t-label mt-[3px] text-mint">{i + 1}</span><span>{p}</span></li>)}
            </ol>
          </FundiNote>
        )}

        {manage && m.status !== "canceled" && !isPast(m) && <CancelMeeting slug={slug} meetingId={m.id} />}
      </div>
    </div>
  );
}

function Confirmed({ m, slug, projectTitle, people }: { m: NonNullable<Awaited<ReturnType<typeof db.meeting>>>; slug: string; projectTitle: string; people: { id: string; name: string; avatarUrl: string | null }[] }) {
  const ev = {
    title: `${m.title} · ${projectTitle}`, startsAt: m.startsAt!, durationMin: m.durationMin, location: m.joinUrl,
    details: [m.note, m.joinUrl && `join: ${m.joinUrl}`, `${SITE_URL}/projects/${slug}/meetings/${m.id}`].filter(Boolean).join("\n\n"),
  };
  const live = isLive(m);
  const past = isPast(m);
  const add = "press t-small inline-flex h-10 items-center justify-center gap-2 rounded-pill border border-line bg-white px-4 font-medium hover:border-ink/30";
  return (
    <>
      <div className="mt-6 rounded-card bg-ink p-5 text-white">
        <p className="t-label text-white/60"><LocalTime iso={m.startsAt!} style="relative" /></p>
        <p className="t-h2 mt-1 text-[24px]"><LocalTime iso={m.startsAt!} style="full" /></p>
        <p className="t-label mt-1 text-white/60">{m.durationMin} minutes · <ZoneName /></p>
        {m.joinUrl && !past && (
          <a href={m.joinUrl} target="_blank" rel="noopener noreferrer"
            className={`press t-small mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-pill font-medium ${live ? "bg-mint text-ink" : "bg-white text-ink hover:bg-fog"}`}>
            {live && <span className="live-dot size-[6px]!" aria-hidden />} join {m.provider === "link" ? "the call" : PROVIDER_LABEL[m.provider].split(" · ")[0]}
          </a>
        )}
        {m.joinUrl && !past && <p className="t-label mt-2 truncate text-center text-white/40">{m.joinUrl.replace(/^https:\/\//, "")}</p>}
      </div>

      {!past && (
        <>
          <Label className="mt-6">add to your calendar</Label>
          {m.calendarSynced && (
            <p className="t-small mt-1 text-grey">invites went out from {m.createdBy.name.split(" ")[0]}&apos;s {m.calendarSynced === "google" ? "google calendar" : "outlook"}, so it&apos;s probably in yours already. otherwise, one tap:</p>
          )}
          <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
            <a className={add} href={googleUrl(ev)} target="_blank" rel="noopener noreferrer">google</a>
            <a className={add} href={outlookUrl(ev, "outlook.live.com")} target="_blank" rel="noopener noreferrer">outlook.com</a>
            <a className={add} href={outlookUrl(ev, "outlook.office.com")} target="_blank" rel="noopener noreferrer">outlook work</a>
            <a className={add} href={`/api/meetings/${m.id}/ics`}>apple · .ics</a>
          </div>
        </>
      )}

      <Label className="mt-6">who</Label>
      <ul className="mt-1">
        {people.map((p) => {
          const yes = m.options.find((o) => o.startsAt === m.startsAt)?.yes.some((x) => x.id === p.id);
          return (
            <li key={p.id} className="flex items-center gap-3 border-b border-line py-2.5">
              <Avatar src={p.avatarUrl} name={p.name} size={28} />
              <span className="flex-1 text-[14px]">{p.name}</span>
              {p.id === m.createdBy.id ? <Chip>organizer</Chip> : yes ? <Chip tone="mint">can make it</Chip> : <Chip>invited</Chip>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

import { db } from "@/lib/data";
import { isDemo, SITE_URL } from "@/lib/env";
import { accountReady } from "@/lib/meetings/providers";
import { feedLinks } from "@/lib/meetings/calendar-links";
import { CALENDAR_ACCOUNTS, type CalendarAccount } from "@/lib/meetings/types";
import { Disconnect, CopyFeed } from "./calendar-buttons";

const INFO: Record<CalendarAccount, { name: string; what: string }> = {
  google: { name: "google", what: "meet links + invites from your google calendar" },
  microsoft: { name: "microsoft", what: "teams links + invites from outlook / microsoft 365" },
  zoom: { name: "zoom", what: "zoom links for the meetings you set up" },
};

// Settings · calendars: connect the accounts that make call links, and subscribe to your meetings feed.
export async function Calendars({ connected, failed }: { connected: string | null; failed: boolean }) {
  const [connections, token] = await Promise.all([db.calendarConnections(), db.calendarFeedToken()]);
  const feed = feedLinks(`${SITE_URL}/api/calendar/feed/${token}.ics`);
  const sub = "press t-small inline-flex h-10 items-center justify-center rounded-pill border border-line bg-white px-4 font-medium hover:border-ink/30";
  return (
    <>
      <h2 className="t-h2">calendars + meetings</h2>
      {connected && <p className="anim-rise t-small mt-3 rounded-card bg-mint-tint px-4 py-3 text-[#0d6b43]">{connected} connected.</p>}
      {failed && <p className="anim-rise t-small mt-3 rounded-card bg-red-tint px-4 py-3 text-red">that didn&apos;t connect. try again.</p>}

      <p className="t-label mt-5 text-grey">your meetings in any calendar</p>
      <p className="t-small mt-1 text-grey">subscribe once. every meeting your teams set shows up by itself, and moves or cancellations update too.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <a className={sub} href={feed.google} target="_blank" rel="noopener noreferrer">google</a>
        <a className={sub} href={feed.outlook} target="_blank" rel="noopener noreferrer">outlook</a>
        <a className={sub} href={feed.apple}>apple</a>
      </div>
      <CopyFeed url={feed.url} />

      <p className="t-label mt-8 text-grey">make call links by themselves</p>
      <p className="t-small mt-1 text-grey">when a meeting you organize gets its time, fundador creates the call and sends the invite from your account. you only connect once.</p>
      <ul className="mt-3">
        {CALENDAR_ACCOUNTS.map((a) => {
          const c = connections.find((x) => x.account === a);
          const ready = isDemo || accountReady(a);
          return (
            <li key={a} className="flex items-center gap-4 border-b border-line py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-[14px]">{INFO[a].name}</p>
                <p className="t-label truncate text-grey">{c ? `connected${c.email ? ` · ${c.email}` : ""}` : ready ? INFO[a].what : "coming soon"}</p>
              </div>
              {c ? <Disconnect account={a} /> : ready ? (
                <a href={`/api/calendar/connect/${a}?back=${encodeURIComponent("/settings?s=calendars")}`} className="press t-small inline-flex h-9 items-center rounded-pill bg-ink px-4 font-medium text-white hover:bg-black">connect</a>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="t-label mt-5 text-grey">no account? meetings get a free jitsi link and anyone can add them with one tap.</p>
    </>
  );
}

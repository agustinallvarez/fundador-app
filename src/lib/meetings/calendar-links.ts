import { endOf } from "./rules";

// "Add to calendar" without connecting anything: Google and Outlook open a pre-filled event,
// Apple / any other calendar takes the .ics file.

const g = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, ""); // 20261220T150000Z

export interface CalEvent {
  title: string;
  startsAt: string;
  durationMin: number;
  details: string;
  location: string | null;
}

export function googleUrl(e: CalEvent) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${g(e.startsAt)}/${g(endOf(e.startsAt, e.durationMin))}`,
    details: e.details,
    ...(e.location ? { location: e.location } : {}),
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** host: outlook.live.com for personal accounts, outlook.office.com for work / school. */
export function outlookUrl(e: CalEvent, host: "outlook.live.com" | "outlook.office.com") {
  const p = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: e.title,
    startdt: e.startsAt,
    enddt: endOf(e.startsAt, e.durationMin),
    body: e.details,
    ...(e.location ? { location: e.location } : {}),
  });
  return `https://${host}/calendar/0/deeplink/compose?${p}`;
}

/** Subscribe links for the personal feed (every confirmed meeting, kept up to date by the calendar app). */
export function feedLinks(httpsUrl: string) {
  const webcal = httpsUrl.replace(/^https?:/, "webcal:");
  return {
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent("fundador")}`,
    apple: webcal,
    url: httpsUrl,
  };
}

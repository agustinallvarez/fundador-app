import Link from "next/link";
import { clsx } from "clsx";
import { db } from "@/lib/data";
import { hasPlan, PLANS } from "@/lib/plans";
import { TopBar } from "@/components/app/top-bar";
import { signOut } from "@/app/actions";
import { PREFS, readPrefs } from "./prefs";
import { PrefToggle } from "./toggle";
import { Calendars } from "./calendars";
import { AiToggle } from "./ai-toggle";
import { aiConsent } from "@/lib/ai-consent";
import { isNativeApp } from "@/lib/native";

export const metadata = { title: "settings" };

const SECTIONS = [
  { id: "notifications", label: "notifications" },
  { id: "calendars", label: "calendars + meetings" },
  { id: "account", label: "account" },
] as const;

// Figma 19.04 · settings. Desktop: sections on the left, the open section on the right.
export default async function Settings({ searchParams }: PageProps<"/settings">) {
  const sp = await searchParams;
  const section = sp.s === "account" ? "account" : sp.s === "calendars" ? "calendars" : "notifications";
  const [viewer, prefs, ai, native] = await Promise.all([db.viewer(), readPrefs(), aiConsent(), isNativeApp()]);
  const link = "flex h-9 shrink-0 items-center whitespace-nowrap rounded-[10px] px-3 text-[14px]";

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="lg:hidden"><TopBar back="/profile" title="settings" /></div>
      <nav className="px-5 lg:border-r lg:border-line lg:px-4 lg:pt-10">
        <h1 className="t-display hidden px-3 lg:block">settings</h1>
        <ul className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:mt-8 lg:block lg:space-y-1 lg:px-0">
          {SECTIONS.map((s) => (
            <li key={s.id} className="shrink-0"><Link href={`/settings?s=${s.id}`} className={clsx(link, section === s.id ? "bg-cobalt-tint text-cobalt" : "text-ink hover:bg-fog")}>{s.label}</Link></li>
          ))}
          <li className="shrink-0"><Link href="/plans" className={clsx(link, "text-ink hover:bg-fog")}>plan + billing</Link></li>
          <li className="shrink-0"><form action={signOut}><button className={clsx(link, "w-full text-grey hover:bg-fog")}>sign out</button></form></li>
        </ul>
      </nav>

      <section className="px-5 pb-10 pt-6 lg:max-w-[560px] lg:px-10 lg:pt-[104px]">
        {section === "calendars" ? (
          <Calendars connected={typeof sp.connected === "string" ? sp.connected : null} failed={typeof sp.calendar_error === "string"} />
        ) : section === "notifications" ? (
          <>
            <h2 className="t-h2">notifications</h2>
            <ul className="mt-4">
              {PREFS.map((p) => (
                <li key={p.key} className="flex items-center gap-4 border-b border-line py-3.5">
                  <div className="flex-1">
                    <p className="text-[14px]">{p.title}</p>
                    <p className="t-label text-grey">{p.hint}</p>
                  </div>
                  <PrefToggle k={p.key} on={prefs[p.key]} label={p.title} />
                </li>
              ))}
            </ul>
            <p className="t-label mt-5 text-grey">quiet hours 22:00 – 8:00 · we never send likes, follows or ads.</p>
          </>
        ) : (
          <>
            <h2 className="t-h2">account</h2>
            <dl className="mt-4">
              {[
                ["name", viewer!.name],
                ["city", viewer!.city],
                ["time per week", `${viewer!.hours} h`],
                ["skills", viewer!.skills.join(", ")],
                ["plan", hasPlan(viewer!.plan) ? native ? viewer!.plan : `${viewer!.plan} · $${PLANS[viewer!.plan].price}/mo` : "no plan"],
                ["founding", viewer!.foundingNumber ? `#${String(viewer!.foundingNumber).padStart(3, "0")}` : "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-line py-3.5">
                  <dt className="text-[14px]">{k}</dt>
                  <dd className="t-label text-grey">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center gap-4 border-b border-line py-3.5">
              <div className="flex-1">
                <p className="text-[14px]">fundi uses ai</p>
                <p className="t-label text-grey">sends your idea, answers, name and tasks to anthropic (claude) to write plans and recaps. off = fundi works from templates.</p>
              </div>
              <AiToggle on={ai === true} />
            </div>
            <Link href="/profile/edit" className="t-small mt-5 inline-flex h-10 items-center rounded-pill border border-line px-6 font-medium hover:border-ink/30">edit profile</Link>
            <Link href="/settings/delete" className="t-small mt-8 block text-red">delete account</Link>
          </>
        )}
      </section>
    </div>
  );
}

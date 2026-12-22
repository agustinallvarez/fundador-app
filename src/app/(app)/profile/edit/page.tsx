import { TopBar } from "@/components/app/top-bar";
import { Label } from "@/components/ui/bits";
import { db } from "@/lib/data";
import { HOURS, SKILLS } from "@/lib/types";
import { updateProfile } from "@/app/actions";

export const metadata = { title: "edit profile" };

const ERRORS: Record<string, string> = { blocked: "that can't be posted here. keep it respectful.", name: "add your name.", skills: "pick one or two skills.", hours: "pick your time per week.", form: "something's missing. check the fields." };

export default async function EditProfile({ searchParams }: PageProps<"/profile/edit">) {
  const viewer = (await db.viewer())!;
  const { error } = await searchParams;
  const err = typeof error === "string" ? ERRORS[error] ?? ERRORS.form : null;
  const field = "mt-2 h-12 w-full rounded-[12px] bg-fog px-4 text-[15px] outline-none focus:ring-1 focus:ring-cobalt";
  return (
    <div>
      <TopBar back="/profile" title="edit profile" />
      <form action={updateProfile} className="mx-auto max-w-[560px] px-5 pb-12 lg:pt-10">
        <h1 className="t-h2 hidden lg:block">edit profile</h1>
        {err && <p role="alert" className="t-small mt-4 rounded-[12px] bg-red-tint px-4 py-3 text-red">{err}</p>}
        <Label className="mt-6">name</Label>
        <input name="name" required maxLength={60} defaultValue={viewer.name} placeholder="first and last name" autoComplete="name" className={field} />
        <Label className="mt-5">city</Label>
        <input name="city" maxLength={80} defaultValue={viewer.city ?? ""} className={field} />
        <Label className="mt-5">time per week</Label>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {HOURS.map((h) => (
            <label key={h} className="cursor-pointer">
              <input type="radio" name="hours" value={h} defaultChecked={viewer.hours === h} className="peer sr-only" />
              <span className="flex h-11 items-center justify-center rounded-pill border border-line text-[14px] peer-checked:border-cobalt peer-checked:bg-cobalt-tint peer-checked:text-cobalt">{h} h</span>
            </label>
          ))}
        </div>
        <Label className="mt-5">what you bring · one or two</Label>
        <div className="mt-2 flex flex-wrap gap-2">
          {SKILLS.map((s) => (
            <label key={s} className="cursor-pointer">
              <input type="checkbox" name="skills" value={s} defaultChecked={viewer.skills.includes(s)} className="peer sr-only" />
              <span className="inline-flex h-10 items-center rounded-pill border border-line px-4 text-[14px] peer-checked:border-cobalt peer-checked:bg-cobalt-tint peer-checked:text-cobalt">{s}</span>
            </label>
          ))}
        </div>
        <button className="mt-8 h-12 w-full rounded-pill bg-ink text-[15px] font-medium text-white">save</button>
      </form>
    </div>
  );
}

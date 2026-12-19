import { Label } from "@/components/ui/bits";
import { ButtonLink } from "@/components/ui/button";
import { TopBar } from "@/components/app/top-bar";

// Figma 16.03 · report sent: a person reviews it within 24 h. you can block right away too.
export default async function ReportSent({ searchParams }: PageProps<"/report/sent">) {
  const sp = await searchParams;
  const user = typeof sp.user === "string" ? sp.user : null;
  const name = typeof sp.name === "string" && sp.name ? sp.name : "them";
  return (
    <div>
      <TopBar back="/projects" close />
      <div className="flex min-h-[calc(100dvh-140px)] flex-col px-5 pb-10 lg:px-10">
        <Label tone="cobalt">report · #{String(sp.ref ?? "")}</Label>
        <h1 className="t-title mt-1">thanks. we&apos;re on it.</h1>
        <p className="t-small mt-2 text-grey">a person on our team reviews it within 24 h.{user ? ` ${name} isn't told who reported.` : ""}</p>
        <div className="mt-5 rounded-card bg-fog p-4">
          <Label>next</Label>
          <p className="t-small mt-1">we&apos;ll message you in inbox with what we did. if it&apos;s money, never send any.</p>
        </div>
        <div className="mt-auto space-y-2 pt-8">
          {user && <ButtonLink href={`/people/${user}/block`} variant="secondary" className="text-red">also block {name}</ButtonLink>}
          <ButtonLink href="/projects" variant="secondary">done</ButtonLink>
        </div>
      </div>
    </div>
  );
}

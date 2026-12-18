import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/data";
import { Avatar, Label } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { Menu } from "@/components/app/menu";
import { UnblockButton } from "./unblock-button";

// Figma 16.01 · someone's profile. "…" opens the same two options everywhere: report, block.
export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const { id } = await params;
  const viewer = await db.viewer();
  if (viewer?.id === id) redirect("/profile");
  const p = await db.person(id);
  if (!p) notFound();
  const first = p.user.name.split(" ")[0];
  return (
    <div>
      <TopBar back="/projects" right={<Menu items={[
        { label: "report", href: `/report?user=${id}&name=${encodeURIComponent(first)}`, danger: true },
        { label: "block", href: `/people/${id}/block`, danger: true },
      ]} />} />
      <div className="px-5 pb-10 lg:px-10">
        <Avatar src={p.user.avatarUrl} name={p.user.name} size={72} />
        <h1 className="t-title mt-4">{p.user.name}</h1>
        <Label className="mt-1">{[p.skills.join(" + "), p.city, `${p.projects} project${p.projects === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</Label>
        {p.blocked && (
          <div className="mt-6 flex items-center justify-between rounded-card bg-fog p-4">
            <p className="t-small text-grey">you blocked {first}.</p>
            <UnblockButton id={id} />
          </div>
        )}
      </div>
    </div>
  );
}

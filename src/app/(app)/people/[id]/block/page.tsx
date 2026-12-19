import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { TopBar } from "@/components/app/top-bar";
import { BlockConfirm } from "./block-confirm";

// Figma 16.04 · block: they can't see your ideas, join projects you lead or message you. they aren't notified.
export default async function Block({ params }: PageProps<"/people/[id]/block">) {
  const { id } = await params;
  const p = await db.person(id);
  if (!p) notFound();
  const first = p.user.name.split(" ")[0];
  return (
    <div>
      <TopBar back={`/people/${id}`} title={p.user.name} close />
      <div className="px-5 pb-10 lg:px-10">
        <h1 className="t-h2">block {first}?</h1>
        <ul className="t-small mt-4 space-y-2">
          {[`${first} can't see your ideas or profile`, `${first} can't join projects you lead`, `${first} can't message you`, "you can unblock from their profile anytime"].map((l) => (
            <li key={l} className="flex gap-2"><span>•</span>{l}</li>
          ))}
        </ul>
        <BlockConfirm id={id} back={`/people/${id}`} />
      </div>
    </div>
  );
}

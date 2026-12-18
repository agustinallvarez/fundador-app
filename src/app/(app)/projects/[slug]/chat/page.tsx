import { db } from "@/lib/data";
import { AvatarStack } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { FundiNote } from "@/components/ui/fundi-note";
import { Avatar } from "@/components/ui/bits";
import { ago } from "@/lib/season";
import { loadProject } from "../data";
import { Composer } from "./composer";

// Team chat. Fundi speaks only when it has something useful.
// Live updates come via Supabase realtime (inbox/notifications module).
export default async function Chat({ params }: PageProps<"/projects/[slug]/chat">) {
  const { slug } = await params;
  const { idea, viewer } = await loadProject(slug);
  const messages = await db.messages(idea.id);
  return (
    <div className="flex min-h-[calc(100dvh-60px)] flex-col lg:min-h-dvh lg:max-w-[880px]">
      <TopBar back={`/projects/${slug}`} title={`${idea.title} · team`} />
      <div className="flex justify-center pb-2"><AvatarStack people={idea.members.map((m) => m.user)} size={22} /></div>
      <div className="flex-1 space-y-3 px-4 pb-4">
        {messages.map((m) => {
          if (!m.user) return <FundiNote key={m.id} meta={ago(m.createdAt)}>{m.body}</FundiNote>;
          const mine = m.user.id === viewer.id;
          return (
            <div key={m.id} className={`flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
              {!mine && <Avatar src={m.user.avatarUrl} name={m.user.name} size={26} />}
              <p className={`max-w-[75%] rounded-[16px] px-3.5 py-2.5 text-[14px] ${mine ? "bg-cobalt text-white" : "bg-fog"}`}>{m.body}</p>
            </div>
          );
        })}
      </div>
      <Composer ideaId={idea.id} />
    </div>
  );
}

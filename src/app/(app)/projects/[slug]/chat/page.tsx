import { db } from "@/lib/data";
import { AvatarStack } from "@/components/ui/bits";
import { TopBar } from "@/components/app/top-bar";
import { loadProject } from "../data";
import { LiveChat } from "./live-chat";

// Team chat. Fundi speaks only when it has something useful.
// Live via Supabase realtime (module 4 · live-chat.tsx); demo mode polls.
export default async function Chat({ params, searchParams }: PageProps<"/projects/[slug]/chat">) {
  const { slug } = await params;
  const { hi } = await searchParams;
  const { idea, viewer } = await loadProject(slug);
  const messages = await db.messages(idea.id);
  return (
    <div className="flex min-h-[calc(100dvh-60px)] flex-col lg:min-h-dvh lg:max-w-[880px]">
      <TopBar back={`/projects/${slug}`} title={`${idea.title} · team`} />
      <div className="flex justify-center pb-2"><AvatarStack people={idea.members.map((m) => m.user)} size={22} /></div>
      <LiveChat ideaId={idea.id} viewerId={viewer.id} initial={messages} members={idea.members.map((m) => m.user)} draft={typeof hi === "string" ? `welcome ${hi.slice(0, 30)}! ` : undefined} />
    </div>
  );
}

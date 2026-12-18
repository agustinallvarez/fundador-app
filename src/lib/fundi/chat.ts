import "server-only";
import { db } from "../data";
import { CAPS, projectFundi } from "./access";
import { chatReply } from "./ai";
import { fundiWeek } from "./engine";
import { fundiDb } from "./store";

/** "@fundi …" in the team chat: fundi answers in one or two lines, if the project has fundi. */
export async function replyInChat(ideaId: string, text: string) {
  const [viewer, project] = await Promise.all([db.viewer(), fundiDb.project(ideaId)]);
  if (!viewer || !project) return;
  const { level } = projectFundi(project.leader, viewer.plan);
  if (!CAPS[level].ask) return;
  try {
    const reply = await chatReply(project, fundiWeek(project.idea), viewer.name.split(" ")[0], text.slice(0, 1000));
    await fundiDb.say(ideaId, reply);
  } catch {
    // fundi stays quiet rather than breaking the chat
  }
}

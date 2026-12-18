import type { NextRequest } from "next/server";
import { db } from "@/lib/data";
import { splitEquity } from "@/lib/projects/rules";

// Figma 15.05 · take it outside. Members only: plan + tasks (csv), chat (txt),
// the equal-parts agreement (markdown, for the lawyer) or all of it in one file.
const csv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET(req: NextRequest, ctx: RouteContext<"/api/projects/[slug]/export">) {
  const { slug } = await ctx.params;
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!viewer) return new Response("unauthorized", { status: 401 });
  if (!idea || !idea.members.some((m) => m.user.id === viewer.id)) return new Response("not a member", { status: 403 });
  const part = req.nextUrl.searchParams.get("part") ?? "all";
  const [tasks, messages, team] = await Promise.all([db.tasks(idea.id), db.messages(idea.id), db.team(idea.id)]);

  const tasksCsv = ["week,title,owner,hours,due,status", ...tasks.map((t) => [t.week, t.title, t.owner?.name, t.hours, t.dueOn, t.status].map(csv).join(","))].join("\n");
  const chat = messages.map((m) => `[${m.createdAt}] ${m.user?.name ?? "fundi"}: ${m.body}`).join("\n");
  const each = splitEquity(team.members.length, team.departed.map((d) => d.vestedPct));
  const agreement = [
    `# ${idea.title} · equal-parts agreement (draft)`,
    "",
    `${idea.pitch}`,
    "",
    `season: ${idea.season?.name ?? "-"} · exported ${new Date().toISOString().slice(0, 10)}`,
    "",
    "## owners",
    ...team.members.map((m) => `- ${m.user.name} · ${m.role === "idea" ? "idea" : m.skill} · ${each}%`),
    ...(team.departed.length ? ["", "## former members (vested parts)", ...team.departed.map((d) => `- ${d.user.name} · ${d.vestedPct}% · ${d.vestedWeeks} of 12 weeks vested`)] : []),
    "",
    "every active owner holds an equal part. this draft is a starting point for a lawyer, not legal advice.",
  ].join("\n");

  const files: Record<string, [string, string, string]> = {
    tasks: [tasksCsv, "text/csv", `${slug}-tasks.csv`],
    chat: [chat, "text/plain", `${slug}-chat.txt`],
    agreement: [agreement, "text/markdown", `${slug}-agreement.md`],
    all: [`${agreement}\n\n## plan + tasks\n\n${tasksCsv}\n\n## team chat\n\n${chat}\n`, "text/markdown", `${slug}-export.md`],
  };
  const [body, type, name] = files[part] ?? files.all;
  return new Response(body, { headers: { "content-type": `${type}; charset=utf-8`, "content-disposition": `attachment; filename="${name}"` } });
}

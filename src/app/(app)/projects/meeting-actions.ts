"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/data";
import { DURATIONS, MAX_OPTIONS, MEETING_PROVIDERS } from "@/lib/meetings/types";
import { isSafeUrl } from "@/lib/meetings/rules";

// Meetings: propose a few times, answer, set, cancel. Every write goes through `db`.

async function asMember(slug: string) {
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea || !viewer || !idea.members.some((m) => m.user.id === viewer.id)) throw new Error("not on this team");
  return { idea, viewer };
}
const base = (slug: string) => `/projects/${slug}/meetings`;

const NewMeeting = z.object({
  slug: z.string(),
  title: z.string().trim().min(2).max(80),
  note: z.string().trim().max(500).optional().default(""),
  durationMin: z.coerce.number().refine((n) => (DURATIONS as readonly number[]).includes(n)),
  provider: z.enum(MEETING_PROVIDERS),
  link: z.string().trim().max(500).optional().default(""),
  options: z.array(z.iso.datetime()).min(1).max(MAX_OPTIONS),
  tz: z.string().max(64).default("UTC"),
});

export async function proposeMeeting(input: z.input<typeof NewMeeting>) {
  const v = NewMeeting.parse(input);
  if (v.provider === "link" && !isSafeUrl(v.link)) return { ok: false as const, error: "paste a link that starts with https://" };
  const future = v.options.filter((o) => new Date(o).getTime() > Date.now() + 60_000);
  if (!future.length) return { ok: false as const, error: "pick at least one time that hasn't passed yet." };
  const { idea } = await asMember(v.slug);
  const res = await db.createMeeting({
    ideaId: idea.id, title: v.title, note: v.note || null, durationMin: v.durationMin, provider: v.provider,
    link: v.provider === "link" ? v.link : null, options: future, tz: v.tz,
  });
  revalidatePath(`/projects/${v.slug}`, "layout");
  redirect(`${base(v.slug)}/${res.id}?${res.confirmed ? "set=1" : "sent=1"}${res.warning ? `&warn=${encodeURIComponent(res.warning)}` : ""}`);
}

export async function answerMeeting(slug: string, meetingId: string, optionIds: string[]) {
  await asMember(slug);
  const res = await db.answerMeeting(meetingId, z.array(z.string().max(64)).max(MAX_OPTIONS).parse(optionIds));
  revalidatePath(`/projects/${slug}`, "layout");
  return res;
}

export async function confirmMeeting(slug: string, meetingId: string, optionId: string) {
  await asMember(slug);
  const res = await db.confirmMeeting(meetingId, optionId);
  revalidatePath(`/projects/${slug}`, "layout");
  return res;
}

export async function cancelMeeting(slug: string, meetingId: string) {
  await asMember(slug);
  await db.cancelMeeting(meetingId);
  revalidatePath(`/projects/${slug}`, "layout");
  redirect(base(slug));
}

export async function disconnectCalendar(account: "google" | "microsoft" | "zoom", back: string) {
  await db.disconnectCalendar(account);
  revalidatePath(back.startsWith("/") ? back.split("?")[0] : "/settings");
}

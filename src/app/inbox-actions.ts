"use server";
// Server actions for module 4: notifications, push, celebrations, age check, account recovery.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/data";
import { isDemo } from "@/lib/env";
import { sendEmail } from "@/lib/notify/email";

const safeNext = (n: unknown, fallback = "/discover") =>
  typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : fallback;

// ───────── push + prefs
const pushSchema = z.object({
  endpoint: z.url().max(1000),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
  userAgent: z.string().max(200).optional(),
});

export async function savePush(sub: unknown, removeEndpoint?: string) {
  const parsed = sub ? pushSchema.parse(sub) : null;
  await db.savePushSubscription(parsed, removeEndpoint ? z.url().max(1000).parse(removeEndpoint) : undefined);
}

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const prefsSchema = z.object({
  mondayPlan: z.boolean(), joins: z.boolean(), slipped: z.boolean(), fridayRecap: z.boolean(), demoDay: z.boolean(),
  newIdeas: z.boolean(), quietOn: z.boolean(), quietFrom: time, quietTo: time, tz: z.string().max(60),
  emailDigest: z.enum(["off", "daily", "weekly"]),
}).partial();

export async function savePrefs(patch: unknown) {
  await db.saveNotificationPrefs(prefsSchema.parse(patch));
  revalidatePath("/inbox/settings");
}

// ───────── celebrations (seal unlock, badge, nudge)
export async function seenCelebration(type: "seal" | "badge" | "nudge", id: string) {
  await db.markCelebrationSeen({ type: z.enum(["seal", "badge", "nudge"]).parse(type), id: z.string().max(80).parse(id) });
  revalidatePath("/", "layout");
}

// ───────── age check (Figma 12.04 / 12.05). Only "18+ yes/no" is kept, never the date.
export async function confirmAge(form: FormData) {
  const { day, month, year, next } = z.object({
    day: z.coerce.number().int().min(1).max(31),
    month: z.coerce.number().int().min(1).max(12),
    year: z.coerce.number().int().min(1900).max(new Date().getFullYear()),
    next: z.string().optional(),
  }).parse(Object.fromEntries(form));
  const born = new Date(Date.UTC(year, month - 1, day));
  if (born.getUTCMonth() !== month - 1) redirect(`/signin/age?error=date&next=${encodeURIComponent(safeNext(next, "/onboarding"))}`);
  const now = new Date();
  let age = now.getUTCFullYear() - year;
  if (now.getUTCMonth() < month - 1 || (now.getUTCMonth() === month - 1 && now.getUTCDate() < day)) age--;

  const jar = await cookies();
  const opts = { path: "/", httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
  if (age < 18) {
    jar.set("fundador_adult", "0", { ...opts, maxAge: 60 * 60 * 24 * 30 });
    redirect("/signin/under-18");
  }
  jar.set("fundador_adult", "1", { ...opts, maxAge: 60 * 60 });
  const viewer = await db.viewer();
  if (viewer) {
    await db.confirmAdult();
    redirect(safeNext(next, "/onboarding"));
  }
  redirect(`/signin?next=${encodeURIComponent(safeNext(next, "/onboarding"))}`);
}

// ───────── account recovery (Figma 12.03). A person on the team answers within a day.
const hits = new Map<string, number[]>();
export async function requestRecovery(_: unknown, form: FormData): Promise<{ ok: boolean; error?: string }> {
  const parsed = z.object({
    reason: z.enum(["no_code", "lost_email", "compromised"]),
    oldEmail: z.email().max(200).optional().or(z.literal("")),
    newEmail: z.email().max(200),
    project: z.string().max(80).optional(),
    website: z.string().max(0).optional(), // honeypot
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "check the email address." };
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"; // cloudflare sets cf-connecting-ip; x-forwarded-for can be spoofed
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (recent.length >= 3) return { ok: false, error: "too many requests. try again in an hour." };
  hits.set(ip, [...recent, now]);

  const r = parsed.data;
  if (!isDemo) {
    const { createServiceClient } = await import("@/lib/supabase/server");
    await createServiceClient().from("recovery_requests").insert({
      reason: r.reason, old_email: r.oldEmail || null, new_email: r.newEmail, project: r.project || null, ip,
    });
  }
  const support = process.env.SUPPORT_EMAIL;
  if (support) {
    await sendEmail({
      to: support,
      subject: `account recovery · ${r.reason}${r.reason === "compromised" ? " · URGENT" : ""}`,
      text: `reason: ${r.reason}\nold email: ${r.oldEmail || "-"}\nnew email: ${r.newEmail}\nproject: ${r.project || "-"}\nip: ${ip}`,
    });
  }
  return { ok: true };
}

"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveAiConsent } from "@/lib/ai-consent";
import { isDemo } from "@/lib/env";
import { PREFS, PREFS_COOKIE, readPrefs, type PrefKey } from "./prefs";

export async function setPref(key: PrefKey, on: boolean) {
  if (!PREFS.some((p) => p.key === key)) return;
  const prefs = { ...(await readPrefs()), [key]: on };
  (await cookies()).set(PREFS_COOKIE, JSON.stringify(prefs), { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  revalidatePath("/settings");
}

export async function setAi(on: boolean) {
  await saveAiConsent(on === true);
  revalidatePath("/settings");
}

/** Deletes the signed-in member for good (typed confirmation on the page). */
export async function deleteMyAccount(form: FormData) {
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== "delete") redirect("/settings/delete?error=confirm");
  if (!isDemo) {
    const { createClient } = await import("@/lib/supabase/server");
    const { deleteAccount } = await import("@/lib/account");
    const sb = await createClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) redirect("/welcome");
    try {
      await deleteAccount(data.user.id, data.user.email ?? null);
    } catch (e) {
      console.error(e);
      redirect("/settings/delete?error=server");
    }
    await sb.auth.signOut({ scope: "local" });
  }
  redirect("/welcome?deleted=1");
}

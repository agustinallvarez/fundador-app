"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { PREFS, PREFS_COOKIE, readPrefs, type PrefKey } from "./prefs";

export async function setPref(key: PrefKey, on: boolean) {
  if (!PREFS.some((p) => p.key === key)) return;
  const prefs = { ...(await readPrefs()), [key]: on };
  (await cookies()).set(PREFS_COOKIE, JSON.stringify(prefs), { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  revalidatePath("/settings");
}

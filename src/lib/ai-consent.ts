import "server-only";
import { cookies } from "next/headers";
import { isDemo } from "./env";

// Fundi's AI runs on Claude (Anthropic). Nothing a member writes goes there until they say yes
// (App Store 5.1.2(i)). The answer lives in the member's auth metadata, so no table is needed.
// true = allowed, false = said no, null = never asked.
const DEMO_COOKIE = "fundador_demo_ai";
type Meta = { ai_consent?: unknown } | undefined;
const read = (m: Meta) => (typeof m?.ai_consent === "boolean" ? m.ai_consent : null);

export async function aiConsent(): Promise<boolean | null> {
  if (isDemo) {
    const v = (await cookies()).get(DEMO_COOKIE)?.value;
    return v === "1" ? true : v === "0" ? false : null;
  }
  const { createClient } = await import("./supabase/server");
  const { data } = await (await createClient()).auth.getUser();
  return read(data.user?.user_metadata);
}

export async function saveAiConsent(allowed: boolean) {
  if (isDemo) {
    (await cookies()).set(DEMO_COOKIE, allowed ? "1" : "0", { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
    return;
  }
  const { createClient } = await import("./supabase/server");
  const { error } = await (await createClient()).auth.updateUser({ data: { ai_consent: allowed } });
  if (error) throw error;
}

/** For cron jobs that send a whole team's data: every one of these members said yes. */
export async function teamAllowsAi(userIds: string[]) {
  if (isDemo) return true;
  const { createServiceClient } = await import("./supabase/server");
  const sb = createServiceClient();
  const all = await Promise.all(userIds.map((id) => sb.auth.admin.getUserById(id)));
  return all.every(({ data }) => read(data.user?.user_metadata) === true);
}

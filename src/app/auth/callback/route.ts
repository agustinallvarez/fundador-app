import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isNativeApp } from "@/lib/native";
import { ADMIN_EMAILS, APP_GATED, WAITLIST_HOME } from "@/lib/env";

const AWAY_DAYS = 3; // after this long, returning people land on "welcome back" (Figma 12.06)

// OAuth + magic link land here with ?code; the 6-digit code screen lands here with ?verified=1.
// Then: 18+ check (only the yes/no is stored), and the returning-user welcome.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/onboarding";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/onboarding";
  const go = (path: string) => NextResponse.redirect(new URL(path, url.origin));

  const supabase = await createClient();
  let userId: string | null = null;
  let email = "";
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) { userId = data.user?.id ?? null; email = data.user?.email ?? ""; }
  } else if (url.searchParams.get("verified")) {
    const u = (await supabase.auth.getUser()).data.user;
    userId = u?.id ?? null;
    email = u?.email ?? "";
  }
  if (!userId) return go("/signin?mode=login&error=1");

  const { data: profile } = await supabase.from("profiles").select("is_adult, onboarded_at, last_seen_at").eq("id", userId).single();
  // the app is closed until the waitlist reaches 100: new accounts go to the waitlist instead
  if (APP_GATED && !profile?.onboarded_at && !ADMIN_EMAILS.includes(email.toLowerCase())) {
    await supabase.auth.signOut();
    return go((await isNativeApp()) ? "/welcome?closed=1" : `${WAITLIST_HOME}?closed=1#waitlist`);
  }
  if (!profile?.is_adult) {
    const jar = await cookies();
    if (jar.get("fundador_adult")?.value === "1") {
      await supabase.from("profiles").update({ is_adult: true }).eq("id", userId);
    } else {
      return go(`/signin/age?next=${encodeURIComponent(next)}`);
    }
  }

  const prev = profile?.last_seen_at ? new Date(profile.last_seen_at).getTime() : null;
  await supabase.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", userId);
  if (!profile?.onboarded_at) return go("/onboarding");
  if (prev && Date.now() - prev > AWAY_DAYS * 864e5) {
    // awaySummary reads last_seen_at, so pass the gap along
    return go(`/back?d=${Math.floor((Date.now() - prev) / 864e5)}`);
  }
  return go(next === "/onboarding" ? "/discover" : next);
}

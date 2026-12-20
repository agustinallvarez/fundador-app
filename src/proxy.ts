import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isDemo, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

// Routes reachable without a session. Cron and webhook routes check their own Bearer secret.
const PUBLIC = [
  "/welcome", "/privacy", "/terms", "/signin", "/auth", "/join", "/j/",
  "/api/waitlist", "/api/calendar/feed/", "/api/stripe/webhook", "/api/billing/grace", "/api/cron/", "/api/notify/deliver",
  "/manifest.webmanifest", "/sw.js",
];

// Refreshes the Supabase session cookie and does an optimistic auth redirect.
// Real authorization happens in the data layer + RLS.
export async function proxy(request: NextRequest) {
  if (isDemo) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  if (!data.user && !PUBLIC.some((p) => path.startsWith(p))) {
    const url = request.nextUrl.clone();
    url.pathname = "/welcome";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp|mp4)$).*)"],
};

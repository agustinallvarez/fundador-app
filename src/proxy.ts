import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { APP_GATED, isDemo, SUPABASE_ANON_KEY, SUPABASE_URL, WAITLIST_HOME } from "@/lib/env";

// Routes reachable without a session. Cron and webhook routes check their own Bearer secret.
const PUBLIC = [
  "/welcome", "/privacy", "/terms", "/support", "/signin", "/auth", "/join", "/j/",
  "/api/waitlist", "/api/calendar/feed/", "/api/stripe/webhook", "/api/apple/webhook", "/api/billing/grace", "/api/cron/", "/api/notify/deliver",
  "/manifest.webmanifest", "/sw.js",
];

// While the app is closed (APP_GATE=waitlist), signed-out visitors only reach sign-in (for the
// team), legal pages, wave claim links and the machine routes; everything else goes to the web.
const GATE_OPEN = ["/signin", "/auth", "/join/", "/privacy", "/terms", "/support", "/site", "/api/", "/manifest.webmanifest", "/sw.js"];

// Refreshes the Supabase session cookie and does an optimistic auth redirect.
// Real authorization happens in the data layer + RLS.
export async function proxy(request: NextRequest) {
  // one canonical host: www.thefundador.com → thefundador.com
  const host = request.headers.get("host") ?? "";
  if (host.startsWith("www.")) {
    const url = request.nextUrl.clone();
    url.host = host.slice(4);
    url.port = "";
    return NextResponse.redirect(url, 308);
  }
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
  // the store apps never land on the marketing site: signed out means /welcome
  const native = (request.headers.get("user-agent") ?? "").includes("FundadorApp/");
  if (!data.user && APP_GATED && !native && !GATE_OPEN.some((p) => path.startsWith(p))) {
    // keep the query (?ref=code from a friend's link) on the way to the site
    const home = new URL(WAITLIST_HOME, request.url);
    home.search = request.nextUrl.search;
    return NextResponse.redirect(home);
  }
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

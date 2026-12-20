import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/data";
import { isDemo } from "@/lib/env";
import { accountReady, authorizeUrl } from "@/lib/meetings/providers";
import { safeBack, withParam } from "@/lib/meetings/rules";
import { CALENDAR_ACCOUNTS, type CalendarAccount } from "@/lib/meetings/types";

// Starts "connect google / microsoft / zoom". The state cookie ties the callback to this browser.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/calendar/connect/[account]">) {
  const { account } = await ctx.params;
  const back = safeBack(req.nextUrl.searchParams.get("back"));
  if (!(CALENDAR_ACCOUNTS as readonly string[]).includes(account)) return new Response("unknown account", { status: 404 });
  const a = account as CalendarAccount;
  if (!(await db.viewer())) return NextResponse.redirect(new URL("/welcome", req.url));

  if (isDemo) {
    // no oauth in demo: mark it connected so the flow can be clicked through
    await db.saveCalendarConnection(a, { accessToken: "demo", refreshToken: null, expiresAt: null, email: null });
    return NextResponse.redirect(new URL(withParam(back, "connected", a), req.url));
  }
  if (!accountReady(a)) return NextResponse.redirect(new URL(withParam(back, "calendar_error", `${a}-not-set-up`), req.url));

  const state = crypto.randomUUID();
  const res = NextResponse.redirect(authorizeUrl(a, state));
  res.cookies.set("fundador_cal_oauth", JSON.stringify({ state, account: a, back }), { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/api/calendar" });
  return res;
}

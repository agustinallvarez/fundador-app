import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/data";
import { exchangeCode } from "@/lib/meetings/providers";
import { CALENDAR_ACCOUNTS, type CalendarAccount } from "@/lib/meetings/types";
import { safeBack, withParam } from "@/lib/meetings/rules";

// OAuth redirect from google / microsoft / zoom. Saves the tokens (server-only table) and goes back.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/calendar/callback/[account]">) {
  const { account } = await ctx.params;
  let saved: { state?: string; account?: string; back?: string } = {};
  try { saved = JSON.parse(req.cookies.get("fundador_cal_oauth")?.value ?? "{}"); } catch { /* empty */ }
  const back = safeBack(saved.back ?? null);
  const fail = (why: string) => {
    const res = NextResponse.redirect(new URL(withParam(back, "calendar_error", why), req.url));
    res.cookies.delete({ name: "fundador_cal_oauth", path: "/api/calendar" });
    return res;
  };
  const q = req.nextUrl.searchParams;
  if (!(CALENDAR_ACCOUNTS as readonly string[]).includes(account) || saved.account !== account) return fail("expired");
  if (!saved.state || q.get("state") !== saved.state) return fail("expired");
  if (q.get("error") || !q.get("code")) return fail("declined");
  try {
    const tokens = await exchangeCode(account as CalendarAccount, q.get("code")!);
    await db.saveCalendarConnection(account as CalendarAccount, tokens);
  } catch {
    return fail("failed");
  }
  const res = NextResponse.redirect(new URL(withParam(back, "connected", account), req.url));
  res.cookies.delete({ name: "fundador_cal_oauth", path: "/api/calendar" });
  return res;
}

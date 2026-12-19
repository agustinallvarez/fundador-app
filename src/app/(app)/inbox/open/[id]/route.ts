import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/data";

// Tapping an inbox row (or a push) marks it read, then goes where it points.
export async function GET(req: NextRequest, { params }: RouteContext<"/inbox/open/[id]">) {
  const { id } = await params;
  const href = await db.markNotificationRead(id);
  const to = href && href.startsWith("/") && !href.startsWith("//") ? href : "/inbox";
  return NextResponse.redirect(new URL(to, req.url));
}

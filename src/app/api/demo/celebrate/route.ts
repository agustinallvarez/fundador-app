import { NextResponse, type NextRequest } from "next/server";
import { isDemo } from "@/lib/env";
import { queueDemoCelebration } from "@/lib/data/demo-inbox";

// Demo QA only: /api/demo/celebrate?type=seal|badge|nudge then open any app screen.
export async function GET(req: NextRequest) {
  if (!isDemo) return NextResponse.json({ error: "demo only" }, { status: 404 });
  const t = req.nextUrl.searchParams.get("type");
  queueDemoCelebration(t === "badge" || t === "nudge" ? t : "seal");
  return NextResponse.redirect(new URL(t === "nudge" ? "/discover" : "/projects", req.url));
}

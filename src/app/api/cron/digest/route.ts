import { NextResponse, type NextRequest } from "next/server";
import { sendDigests } from "@/lib/notify/deliver";

// Daily at 08:00 UTC (vercel.json crons). Weekly digests go out on mondays.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await sendDigests());
}

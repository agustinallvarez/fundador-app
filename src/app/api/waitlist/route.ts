import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isDemo } from "@/lib/env";
import { HOURS, SKILLS } from "@/lib/types";
import { FOUNDING_LIMIT } from "@/lib/plans";

// Public endpoint used by the marketing site's waitlist form.
// POST { email, skills | role, hours?, idea?, ideaSkills?, ref? } → { position, founding, refCode, shareUrl, invited, foundingLeft, total }
// Roles accept the web's short names too: dev → development, ops → operations.
// Rules (Agustin, 2026-12-18): each friend who joins with your link moves you up 10 spots;
// the first 100 of the line are the Founding 100; the app opens when the list reaches 100.
// GET → { foundingLeft, total } for the live counter.

const ALLOWED = (process.env.WAITLIST_ALLOWED_ORIGINS ?? "https://thefundador.com,https://www.thefundador.com,http://localhost:3000").split(",");
const SHARE_BASE = process.env.WAITLIST_SHARE_BASE ?? "https://thefundador.com/?ref=";

function cors(req: NextRequest, res: NextResponse) {
  const origin = req.headers.get("origin");
  if (origin && ALLOWED.includes(origin)) {
    res.headers.set("access-control-allow-origin", origin);
    res.headers.set("vary", "origin");
    res.headers.set("access-control-allow-methods", "GET,POST,OPTIONS");
    res.headers.set("access-control-allow-headers", "content-type");
  }
  return res;
}

// naive per-instance rate limit: 5 sign-ups / minute / ip
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

const ALIAS: Record<string, string> = { dev: "development", ops: "operations" };
const skill = z.preprocess((v) => (typeof v === "string" ? ALIAS[v.toLowerCase()] ?? v.toLowerCase() : v), z.enum(SKILLS));

const Body = z.object({
  email: z.string().email().max(200),
  skills: z.array(skill).max(2).optional(),
  role: skill.optional(),
  ideaSkills: z.array(skill).max(4).optional(),
  hours: z.enum(HOURS).optional(),
  idea: z.string().max(400).optional(),
  ref: z.string().max(32).regex(/^[a-z0-9]+$/i).optional(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

// demo store so the web can be wired up before Supabase exists
const demoList: { email: string; ref: string; boost: number; by?: string }[] = [];

export async function OPTIONS(req: NextRequest) {
  return cors(req, new NextResponse(null, { status: 204 }));
}

export async function GET(req: NextRequest) {
  if (isDemo) return cors(req, NextResponse.json({ foundingLeft: Math.max(0, FOUNDING_LIMIT - 37 - demoList.length), total: 142 + demoList.length }));
  const { createServiceClient } = await import("@/lib/supabase/server");
  const { count } = await createServiceClient().from("waitlist").select("id", { count: "exact", head: true });
  return cors(req, NextResponse.json({ foundingLeft: Math.max(0, FOUNDING_LIMIT - (count ?? 0)), total: count ?? 0 }));
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return cors(req, NextResponse.json({ error: "slow_down" }, { status: 429 }));
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return cors(req, NextResponse.json({ error: "invalid" }, { status: 400 }));
  const { email, role, hours, idea, ref, ideaSkills } = parsed.data;
  const skills = parsed.data.skills ?? (role ? [role] : []);

  if (isDemo) {
    let row = demoList.find((r) => r.email === email.toLowerCase());
    if (!row) {
      row = { email: email.toLowerCase(), ref: Math.random().toString(36).slice(2, 10), boost: 0, by: ref };
      demoList.push(row);
      const referrer = demoList.find((r) => r.ref === ref && r !== row);
      if (referrer) referrer.boost++;
    }
    const position = Math.max(1, 142 + demoList.indexOf(row) + 1 - row.boost * 10);
    return cors(req, NextResponse.json({ position, founding: position <= FOUNDING_LIMIT, refCode: row.ref, shareUrl: SHARE_BASE + row.ref, invited: row.boost, foundingLeft: Math.max(0, FOUNDING_LIMIT - 37 - demoList.length), total: 142 + demoList.length }));
  }

  const { createServiceClient } = await import("@/lib/supabase/server");
  const { data, error } = await createServiceClient().rpc("waitlist_join", {
    p_email: email, p_skills: skills, p_hours: hours ?? null, p_idea: idea ?? null, p_ref: ref ?? null, p_idea_skills: ideaSkills ?? [],
  });
  if (error || !data?.[0]) return cors(req, NextResponse.json({ error: "server" }, { status: 500 }));
  const r = data[0];
  return cors(req, NextResponse.json({ position: r.place, refCode: r.ref_code, shareUrl: SHARE_BASE + r.ref_code, invited: r.invited ?? 0, foundingLeft: r.founding_left, total: r.total, founding: r.founding }));
}

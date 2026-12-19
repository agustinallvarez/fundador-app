// Cloudflare entry: the OpenNext worker for every request, plus Cron Triggers
// (wrangler.jsonc → triggers.crons) that call our cron routes with CRON_SECRET.
// Same schedule as vercel.json, which only applies on Vercel. (Excluded from tsconfig: .open-next only exists after a build.)
import { default as handler } from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string; NEXT_PUBLIC_SITE_URL?: string };

const JOBS: Record<string, string[]> = {
  "0 7 * * *": ["/api/cron/fundi?job=daily", "/api/billing/grace", "/api/waitlist/waves"],
  "0 8 * * *": ["/api/cron/digest"],
  "0 17 * * 5": ["/api/cron/fundi?job=friday"],
};

export default {
  fetch: handler.fetch,
  async scheduled(event: { cron: string }, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const base = env.NEXT_PUBLIC_SITE_URL ?? "https://app.fundador.ai";
    for (const path of JOBS[event.cron] ?? []) {
      const req = new Request(new URL(path, base), { headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` } });
      ctx.waitUntil(handler.fetch(req, env, ctx));
    }
  },
};

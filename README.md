# fundador · app v1

Join an idea, build a business. Every member owns an equal part, and fundi (the AI team lead) keeps the team moving for an 8-week season.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

With no Supabase keys the app runs in **demo mode**: you are marta (design) in team harvest, with seed data. Plans are simulated with a cookie, so the paywall and "start 7 days free" work end to end. Copy `.env.example` to `.env.local` to go live.

## Stack

| layer | choice |
| --- | --- |
| app | Next.js 16 (App Router, Server Actions), TypeScript, Tailwind 4. One responsive PWA for mobile and desktop |
| data + auth | Supabase: Postgres + RLS, magic link / Google / Apple, realtime |
| payments | Stripe Checkout + webhooks, 7-day trial on every tier |
| fundi | Claude via `@anthropic-ai/sdk`, streaming |

Next 16 notes: middleware is now `src/proxy.ts`; `cookies()`, `params` and `searchParams` are async. Read `node_modules/next/dist/docs/` before using an API you're unsure of.

## Map

```
supabase/migrations/0001_init.sql   schema, RLS, join_idea(), waitlist_join()
src/lib/types.ts                    domain types
src/lib/plans.ts                    pricing + entitlements (single source of truth)
src/lib/data/source.ts              DataSource interface: everything the UI can ask
src/lib/data/{demo,supabase}.ts     the two implementations (picked in data/index.ts)
src/lib/demo/seed.ts                demo personas + data (mirrors Figma)
src/app/actions.ts                  server actions (join, post, tasks, check-in, trial…)
src/components/ui/*                 design system: button, chip, avatar, spot dots, week bar,
                                    idea card, fundi note, sheet, Φ dot cloud, dot icons
src/components/app/*                nav (tab bar + desktop sidebar), top bar, task row
src/app/(app)/*                     signed-in screens with the tab bar
src/app/{welcome,signin,onboarding,waitlist}
src/app/api/waitlist                public endpoint for the marketing site (CORS, honeypot, rate limit)
src/app/api/fundi                   ask fundi (streaming)
src/app/api/stripe/{checkout,webhook}
```

## Rules baked in (decided by Agustin)

- No free plan. builder $9 (join up to 3 teams, fundi basic, check-ins), founder $29 (post + lead up to 10 ideas, full fundi), studio $99 (unlimited). 7-day trial. Founding 100: 3 months builder free, then founder at $14.50/mo for life.
- Without a plan you see 3 ideas, the rest blurred. Joining or posting opens the paywall. The onboarding paywall can be skipped ("look around first").
- Equity is always equal: 100 / owners, computed, never stored.
- Hub is 18+ (confirmed at sign-in).
- Launch is waitlist-first: the web collects email + role + optional idea + referrals (+10 spots per friend). The first 100 of the line are the Founding 100, and the app opens once the list reaches 100.
- Calendar: teams build for 8 to 12 weeks (`seasons.weeks`), first demo day between week 12 and 16.
- Visual system: Figma page "02 · App · final". cobalt = action and the open spot, mint = fundi and done, red = only when someone is waiting, black = fundi. Content in English, lowercase.

## Inbox, notifications, seals (module 4)

- **Inbox** (`/inbox`, Figma 08.01): grouped needs you · fundi · season. Only a person waiting on you gets the red dot. Rows open through `/inbox/open/[id]` (marks read). `/inbox/joined/[slug]/[user]` is the "someone joined" moment (08.02). Settings at `/inbox/settings` (17.04).
- **Fan-out lives in Postgres** (`supabase/migrations/0002_*`): triggers on memberships, ideas, messages (@handle mentions), fundi_events, seals and badges write `notifications`. Other modules award seals with `select award_seal(user, 'landing', idea)`.
- **Delivery**: add a Supabase Database Webhook on `notifications` INSERT → `POST /api/notify/deliver` with header `x-webhook-secret: $NOTIFY_WEBHOOK_SECRET`. It sends web push (VAPID, `public/sw.js`) per the rules in `src/lib/notify/rules.ts` (per-type switches, quiet hours, seals never pushed) and emails wave invites right away. `/api/cron/digest` (vercel.json, daily 08:00 UTC, `Authorization: Bearer $CRON_SECRET`) sends the daily/weekly digest through Resend.
- **Push permission** is asked only after the first-team seal (17.01 → `/inbox/allow`), never on first launch.
- **Realtime**: `LiveChat` appends `messages` INSERTs live; `<LiveRefresh table filter />` re-renders a screen on any row change (used for the unread badge). Demo mode polls.
- **Celebrations** (`src/components/inbox/celebration.tsx`): one per open, from unseen `seals` / `badges` / `nudges` (max 1 nudge a day). The seal builds from cobalt + mint dots in 1.6 s, Φ last. Demo QA: `/api/demo/celebrate?type=seal|badge|nudge`.
- **Sign-in** (Figma 12): `/signin?mode=login` (welcome back), 6-digit email code at `/signin/code` (put `{{ .Token }}` in the Supabase magic-link email template), `/signin/trouble` (recovery requests → `recovery_requests` + `SUPPORT_EMAIL`), `/signin/age` asks the date of birth once and keeps only 18+ yes/no, `/signin/under-18` points to the academy. Returning after 3+ days lands on `/back` (12.06).

## Modules (parallel work)

Each module owns its folder and extends `DataSource` rather than calling Supabase from pages.

1. **payments**: Stripe products, founding-100 coupon, customer portal, trial reminders, plans page states (`src/app/api/stripe`, `src/app/(app)/plans`).
2. **season + projects**: seasons/waves, week rollover, task CRUD, steps, owner approval for founder ideas, demo day, after demo day (`src/app/(app)/projects`).
3. **fundi**: weekly plan generation, follow-ups, slip options, friday recap, tools that apply changes (`src/app/api/fundi`, `src/app/(app)/fundi`, cron).
4. **inbox + notifications + realtime**: notification fan-out, push/email, realtime chat and spots, seals + badges pop-ups (`src/app/(app)/inbox`).
5. **waitlist + launch**: wire the web form to `/api/waitlist`, wave invites + 48 h claim, founding activation, in-app waitlist screens (`src/app/waitlist`).
6. **desktop**: desktop layouts for Figma 11 + 19 (sidebar is in place), PWA install, optional Tauri wrapper.
7. **safety**: report + block, moderation queue.

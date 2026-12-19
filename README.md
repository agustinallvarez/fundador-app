# fundador · app v1

Join an idea, build a business. Every member owns an equal part, and fundi (the AI team lead) keeps the team moving through a season: up to 12 weeks to build, demo day around week 16.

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

## iOS + Android (Capacitor)

The store apps are a native shell (Capacitor 9) around the live web app: one codebase, `ios/` and `android/` are generated projects. The shell loads `CAP_SERVER_URL` (default `https://app.fundador.ai`), adds `FundadorApp/1` to the user agent so the server knows it's the app, registers for native push (`src/components/app/native-bridge.tsx` → `/api/push/register` → `push_tokens`), opens the right screen when a notification is tapped, and handles the Android back button.

**Billing stays on the web.** Subscriptions are sold with Stripe on the website only. Inside the store apps the paywall never shows prices or a checkout: it says the membership isn't active and, where the store allows linking out, opens fundador.ai in the browser. That switch is `NATIVE_EXTERNAL_PURCHASE_LINK=1` and must be checked per country before publishing (Apple allows external purchase links in the US storefront since 2025; elsewhere rules differ, and Google Play has its own). Members who pay on the web sign in to the app with the same account.

### What Agustin needs to build and publish

- **iOS:** a Mac with Xcode (latest) and CocoaPods, plus an Apple Developer account ($99/year). Then `npm install && CAP_SERVER_URL=https://app.fundador.ai npm run ios`, set the signing team in Xcode, enable the **Push Notifications** capability, upload an APNs key to the push provider, and archive → App Store Connect.
- **Android:** Android Studio and a Google Play Console account ($25 once). `npm run android`, add `google-services.json` from Firebase for push, build a signed AAB and upload it to Play Console.
- **Both:** the web app must be deployed first (the shell loads it), app icons and splash in the native projects, a privacy policy URL, and store listing screenshots. Review notes should explain that membership is bought on the web.
- Local testing on a phone: run `npm run dev`, then `CAP_SERVER_URL=http://<your-lan-ip>:3000 npx cap sync` and run from Xcode / Android Studio.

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
src/app/api/waitlist/waves          admin + cron: open a wave (48 h claim links by email), expire invites
src/app/join/[token]                the claim link: your wave is open / founding 100 / missed wave
src/lib/waitlist/invites.ts         waves + claim logic (demo tokens: demo, demo-expired, demo-claimed)
web/                                the marketing site (static), wired to /api/waitlist; see web/README.md
src/app/api/fundi                   ask fundi (streaming)
src/app/api/stripe/{checkout,webhook}
```

## Payments (module 1)

Everything lives in `src/lib/billing` (rules, demo, Stripe) and `src/app/(app)/billing` (screens + server actions). Pages read billing with `db.billing()`; writes go through the actions in `src/app/(app)/billing/actions.ts`.

| flow | where | Figma |
| --- | --- | --- |
| paywall (onboarding, discover blur, join, post, projects, fundi, change plan) | `/plans?for=…` | 13.01, 20.01–20.04 |
| checkout | Stripe Checkout (cards + Apple Pay / Google Pay) | 13.02 |
| your 7 days start now | `/billing/started` | 13.03 |
| trial ends soon (+ strip in the app) | `/billing/trial-ending` | 13.04 |
| payment failed, 3 days of grace | `/billing/payment-failed` | 13.05 |
| plan + billing | `/billing` (card, invoices, email via the Stripe portal) | 13.06 |
| cancel at period end, resume | `/billing/cancel` | 13.07 |
| founding 100: 3 months builder free, then founder 50% for life | `/billing/founding` | 13.08 |

Rules: trial once per person. Founding 100 get builder free for 3 months (Stripe trial), and founder always at 50% (coupon, forever). At month 3 they choose; doing nothing keeps them on builder at $9, nobody is moved to a pricier plan silently. A failed charge keeps access for 3 days (`grace_until`), then `profiles.plan` goes to none until `invoice.paid`. Joining after paying lands straight on "you're in".

**Demo:** `/billing` has a panel to jump to any state (trial ending, payment failed, founding…). The demo viewer is founding #037, but founding terms are off until you pick "no plan · founding 100".

**Going live (test mode first):**
1. `STRIPE_SECRET_KEY=sk_test_… node scripts/stripe-setup.mjs` → paste the printed `STRIPE_PRICE_*` and `STRIPE_COUPON_FOUNDING` into `.env.local`.
2. Webhook → `/api/stripe/webhook` with events `checkout.session.completed`, `customer.subscription.created|updated|deleted|trial_will_end`, `invoice.paid`, `invoice.payment_failed`. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
3. Stripe dashboard → Billing → Revenue recovery: retries over 3 days, then cancel the subscription. Turn on Apple Pay / Google Pay in payment methods.
4. Run migration `0003_billing.sql`, then call `GET /api/billing/grace` daily with `Authorization: Bearer $CRON_SECRET`.
5. Swap to `sk_live_` keys at launch (re-run the setup script with `--live`).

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
- **Fan-out lives in Postgres** (`supabase/migrations/0007_*`): triggers on memberships, ideas, messages (@handle mentions), fundi_events, seals and badges write `notifications`. Other modules award seals with `select award_seal(user, 'landing', idea)`.
- **Delivery**: add a Supabase Database Webhook on `notifications` INSERT → `POST /api/notify/deliver` with header `x-webhook-secret: $NOTIFY_WEBHOOK_SECRET`. It sends web push (VAPID, `public/sw.js`) and native push to the Capacitor shell's `push_tokens` through FCM HTTP v1 (`FCM_*` env) per the rules in `src/lib/notify/rules.ts` (per-type switches, quiet hours, seals never pushed) and emails wave invites right away. `/api/cron/digest` (vercel.json, daily 08:00 UTC, `Authorization: Bearer $CRON_SECRET`) sends the daily/weekly digest through Resend.
- **Push permission** is asked only after the first-team seal (17.01 → `/inbox/allow`), never on first launch.
- **Realtime**: `LiveChat` appends `messages` INSERTs live; `<LiveRefresh table filter />` re-renders a screen on any row change (used for the unread badge). Demo mode polls.
- **Celebrations** (`src/components/inbox/celebration.tsx`): one per open, from unseen `seals` / `badges` / `nudges` (max 1 nudge a day). The seal builds from cobalt + mint dots in 1.6 s, Φ last. Demo QA: `/api/demo/celebrate?type=seal|badge|nudge`.
- **Sign-in** (Figma 12): `/signin?mode=login` (welcome back), 6-digit email code at `/signin/code` (put `{{ .Token }}` in the Supabase magic-link email template), `/signin/trouble` (recovery requests → `recovery_requests` + `SUPPORT_EMAIL`), `/signin/age` asks the date of birth once and keeps only 18+ yes/no, `/signin/under-18` points to the academy. Returning after 3+ days lands on `/back` (12.06).

## Fundi (the ai project manager)

v1 scope (Agustin, 2026-12-19): fundi is a pm, not a chat. It collects what the team wants to build (interview), sets and assigns the main tasks (12-week plan + monday plan), tracks them (reminders, follow-ups, slips, friday recap) and motivates with that tracking (cheers). It does not answer questions about the project: "ask fundi" and "@fundi" in chat are out until v2.

Design: Figma page 02, sections 05 (fundi) and 18 (fundi by plan), board 00b (fundi figure).

```
src/lib/fundi/engine.ts      rules without the model: 12-week roadmap, monday plan, reminders,
                             follow-ups, slip options (more time / split / cut), cheers, friday recap
src/lib/fundi/access.ts      fundi comes with the project: leader on founder/studio = full pm for
                             the team; builder = basic (own tasks, check-ins, reminders);
                             leader's plan ended = paused
src/lib/fundi/ai.ts          Claude: onboarding interview, roadmap draft, recap wording.
                             Every call has a no-key fallback
src/lib/fundi/runner.ts      the clock: daily 07:00 UTC + friday 17:00 UTC (vercel.json → /api/cron/fundi)
src/lib/fundi/store/*        FundiStore (demo + supabase), kept apart from DataSource
src/app/(app)/fundi/*        feed + week progress, monday plan, slip, recap, interview, 12-week plan, settings
src/components/ui/fundi-figure.tsx   the living dot figure: forming / thinking / writing / ready
supabase/migrations/0008_fundi.sql   roadmaps, interviews, settings, event dedupe
```

Env: `ANTHROPIC_API_KEY`, `FUNDI_MODEL` (default `claude-sonnet-5-5`), `CRON_SECRET`. Requests use server-side refusal fallbacks (`fallbacks: "default"`).
Demo: the fundi tab has "run daily check", "run friday recap" and "leader plan ended" buttons. Posting an idea (founder) opens the interview.

## Modules (parallel work)

Each module owns its folder and extends `DataSource` rather than calling Supabase from pages.

1. **payments**: Stripe products, founding-100 coupon, customer portal, trial reminders, plans page states (`src/app/api/stripe`, `src/app/(app)/plans`).
2. **season + projects** (done, see below): seasons/waves, task CRUD, steps, owner approval, leader tools, demo day, after demo day (`src/app/(app)/projects`).
3. **fundi**: weekly plan generation, follow-ups, slip options, friday recap, tools that apply changes (`src/app/api/fundi`, `src/app/(app)/fundi`, cron).
4. **inbox + notifications + realtime**: notification fan-out, push/email, realtime chat and spots, seals + badges pop-ups (`src/app/(app)/inbox`).
5. **waitlist + launch**: wire the web form to `/api/waitlist`, wave invites + 48 h claim, founding activation, in-app waitlist screens (`src/app/waitlist`).
6. **desktop**: done for the v1 web app: every signed-in screen works at 1440 next to the 240 sidebar (Figma 11 + 19) and stays the mobile layout under `lg` (1024). Desktop-only pieces: discover list + idea panel (`?idea=`), project week columns (`week-desktop.tsx`), fundi feed + ask side by side, inbox list + detail (`?n=`), plans in three columns, `/settings`. Rule: mobile classes first, desktop with `lg:`; never fork a page. Next: PWA install prompt.
7. **safety**: report + block are in (projects module); moderation queue still open.
8. **native**: Capacitor shell is set up (see above). Sending push lives in the notifications module.

## Projects module

| piece | where |
| --- | --- |
| calendar: kickoff wk 1 · build 2–8 · test 9–12 · launch 13–16 · demo day wk 16; pauses stop a team's clock | `src/lib/season.ts` |
| rules: equal parts minus departed vested parts, 12-week vesting, pause max 2 weeks, 3-day answers, 48 h votes (ties keep building), 5-min slots until wk 14 | `src/lib/projects/rules.ts` |
| `ProjectsSource` (extends `DataSource`), demo + supabase | `src/lib/data/{projects-source,demo-projects,supabase-projects}.ts` |
| schema + RPCs (remove_member, pause_idea, decide_request, book_demo_slot, propose_next, cast_vote, team_problem, block-aware RLS) | `supabase/migrations/0006_projects_seasons.sql` |
| actions | `src/app/(app)/projects/actions.ts` |
| screens: season, demo-day (book, rehearse, live, seal), team (full, remove, spot, requests), pause, edit, leave, problem, next (wrapped, propose, vote, season, export, closed), tasks/new | `src/app/(app)/projects/[slug]/*` |
| season forming + waves, people/[id] (+ block), report (+ sent), export api | `src/app/(app)/{season,people,report}`, `src/app/api/projects/[slug]/export` |

Demo: marta leads **frame** (requests, remove, pause, edit) and is in **sunday**, a team whose demo day is over (wrapped, vote). `/season?view=forming` shows the forming state.

## Deploy on Cloudflare (Workers + OpenNext)

- `npm run cf:preview` builds with `@opennextjs/cloudflare` and runs it locally in workerd; `npm run cf:deploy` ships it. Config: `wrangler.jsonc`, `open-next.config.ts`, `worker.ts`.
- `worker.ts` adds Cron Triggers that call the cron routes with `CRON_SECRET` (fundi daily 07:00 UTC + grace + waitlist invite expiry, digest 08:00, fundi friday 17:00). `vercel.json` only matters on Vercel.
- `NEXT_PUBLIC_*` values are baked in at build time, so set them as build variables too (Workers Builds → Settings → Build variables), and the secrets under Variables and Secrets.
- After the first deploy: add the URL to Supabase → Auth → URL configuration (site URL + redirect `/auth/callback`), create the Stripe webhook to `/api/stripe/webhook` and save its secret, and point the Supabase `notifications` INSERT webhook at `/api/notify/deliver`.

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
4. Run migration `0002_billing.sql`, then call `GET /api/billing/grace` daily with `Authorization: Bearer $CRON_SECRET`.
5. Swap to `sk_live_` keys at launch (re-run the setup script with `--live`).

## Rules baked in (decided by Agustin)

- No free plan. builder $9 (join up to 3 teams, fundi basic, check-ins), founder $29 (post + lead up to 10 ideas, full fundi), studio $99 (unlimited). 7-day trial. Founding 100: 3 months builder free, then founder at $14.50/mo for life.
- Without a plan you see 3 ideas, the rest blurred. Joining or posting opens the paywall. The onboarding paywall can be skipped ("look around first").
- Equity is always equal: 100 / owners, computed, never stored.
- Hub is 18+ (confirmed at sign-in).
- Launch is waitlist-first: the web collects email + role + optional idea + referrals (+10 spots per friend). The first 100 of the line are the Founding 100, and the app opens once the list reaches 100.
- Calendar: teams build for 8 to 12 weeks (`seasons.weeks`), first demo day between week 12 and 16.
- Visual system: Figma page "02 · App · final". cobalt = action and the open spot, mint = fundi and done, red = only when someone is waiting, black = fundi. Content in English, lowercase.

## Modules (parallel work)

Each module owns its folder and extends `DataSource` rather than calling Supabase from pages.

1. **payments**: Stripe products, founding-100 coupon, customer portal, trial reminders, plans page states (`src/app/api/stripe`, `src/app/(app)/plans`).
2. **season + projects**: seasons/waves, week rollover, task CRUD, steps, owner approval for founder ideas, demo day, after demo day (`src/app/(app)/projects`).
3. **fundi**: weekly plan generation, follow-ups, slip options, friday recap, tools that apply changes (`src/app/api/fundi`, `src/app/(app)/fundi`, cron).
4. **inbox + notifications + realtime**: notification fan-out, push/email, realtime chat and spots, seals + badges pop-ups (`src/app/(app)/inbox`).
5. **waitlist + launch**: wire the web form to `/api/waitlist`, wave invites + 48 h claim, founding activation, in-app waitlist screens (`src/app/waitlist`).
6. **desktop**: desktop layouts for Figma 11 + 19 (sidebar is in place), PWA install, optional Tauri wrapper.
7. **safety**: report + block, moderation queue.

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

## Modules (parallel work)

Each module owns its folder and extends `DataSource` rather than calling Supabase from pages.

1. **payments**: Stripe products, founding-100 coupon, customer portal, trial reminders, plans page states (`src/app/api/stripe`, `src/app/(app)/plans`).
2. **season + projects** (done, see below): seasons/waves, task CRUD, steps, owner approval, leader tools, demo day, after demo day (`src/app/(app)/projects`).
3. **fundi**: weekly plan generation, follow-ups, slip options, friday recap, tools that apply changes (`src/app/api/fundi`, `src/app/(app)/fundi`, cron).
4. **inbox + notifications + realtime**: notification fan-out, push/email, realtime chat and spots, seals + badges pop-ups (`src/app/(app)/inbox`).
5. **waitlist + launch**: wire the web form to `/api/waitlist`, wave invites + 48 h claim, founding activation, in-app waitlist screens (`src/app/waitlist`).
6. **desktop**: desktop layouts for Figma 11 + 19 (sidebar is in place), PWA install.
7. **safety**: report + block are in (projects module); moderation queue still open.
8. **native**: Capacitor shell is set up (see above). Sending push lives in the notifications module.

## Projects module

| piece | where |
| --- | --- |
| calendar: kickoff wk 1 · build 2–8 · test 9–12 · launch 13–16 · demo day wk 16; pauses stop a team's clock | `src/lib/season.ts` |
| rules: equal parts minus departed vested parts, 12-week vesting, pause max 2 weeks, 3-day answers, 48 h votes (ties keep building), 5-min slots until wk 14 | `src/lib/projects/rules.ts` |
| `ProjectsSource` (extends `DataSource`), demo + supabase | `src/lib/data/{projects-source,demo-projects,supabase-projects}.ts` |
| schema + RPCs (remove_member, pause_idea, decide_request, book_demo_slot, propose_next, cast_vote, team_problem, block-aware RLS) | `supabase/migrations/0005_projects_seasons.sql` |
| actions | `src/app/(app)/projects/actions.ts` |
| screens: season, demo-day (book, rehearse, live, seal), team (full, remove, spot, requests), pause, edit, leave, problem, next (wrapped, propose, vote, season, export, closed), tasks/new | `src/app/(app)/projects/[slug]/*` |
| season forming + waves, people/[id] (+ block), report (+ sent), export api | `src/app/(app)/{season,people,report}`, `src/app/api/projects/[slug]/export` |

Demo: marta leads **frame** (requests, remove, pause, edit) and is in **sunday**, a team whose demo day is over (wrapped, vote). `/season?view=forming` shows the forming state.

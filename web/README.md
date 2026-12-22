# fundador · web (waitlist launch)

Static site (Figma home v22, from `/mnt/project-files/web/proto-v22`). Everything on the page leads to the waitlist form, which posts to the app.

## Deploy

1. Host this folder as-is (Vercel/Netlify/Cloudflare Pages, no build step) on `thefundador.com`.
2. In `index.html`, `<meta name="fundador-api" content="https://thefundador.com">` must point at the deployed app. Leave it empty if the site and the app share an origin.
3. On the app, set `WAITLIST_ALLOWED_ORIGINS` to the site's origins (e.g. `https://thefundador.com,https://www.thefundador.com`) and `WAITLIST_SHARE_BASE=https://thefundador.com/?ref=`.

## What the form does

- `GET /api/waitlist` on load: live "x / 100 founding places taken".
- `POST /api/waitlist` with `{ email, role, idea?, ideaSkills?, ref?, website }` (`website` is the honeypot). Answer: position, founding, share link, friends joined.
- A friend's link `?ref=code` is kept for the session and sent with the sign-up (+10 places for the friend).
- The result is kept in localStorage so a returning visitor sees their place.

## After the list reaches 100

`POST /api/waitlist/waves` with `authorization: Bearer $CRON_SECRET` and `{ "size": 25 }` opens a wave: the top of the line gets an email (Supabase Auth invite) with a link to `/join/<token>`, valid 48 h. Run `GET /api/waitlist/waves` hourly to expire unclaimed invites. Set the invite email template and SMTP in Supabase.

// When Supabase isn't configured the app runs in demo mode with seed data,
// so anyone can open a preview without keys.
// Accept the URL with or without a pasted "/rest/v1/" tail; supabase-js wants the bare project URL.
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isDemo = !SUPABASE_URL || !SUPABASE_ANON_KEY;
// Sign-in buttons beyond email, comma separated ("google,apple"). List one only once it is on in Supabase Auth.
export const AUTH_PROVIDERS = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? "").split(",").map((p) => p.trim());
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// Launch gate (Agustin, 2026-12-20): until the waitlist reaches 100 the app stays closed.
// APP_GATE=waitlist sends signed-out visitors to the marketing site and keeps new accounts out;
// people who already finished onboarding (the team, QA) and ADMIN_EMAILS can still sign in.
export const APP_GATED = process.env.APP_GATE === "waitlist";
export const WAITLIST_HOME = process.env.WAITLIST_HOME ?? "/site/";
export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

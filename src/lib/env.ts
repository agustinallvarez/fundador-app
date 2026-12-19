// When Supabase isn't configured the app runs in demo mode with seed data,
// so anyone can open a preview without keys.
// Accept the URL with or without a pasted "/rest/v1/" tail; supabase-js wants the bare project URL.
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isDemo = !SUPABASE_URL || !SUPABASE_ANON_KEY;
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

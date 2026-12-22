"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient, createServiceClient } from "@/lib/supabase/server";

// App Review can't read our inbox, so one account (REVIEW_EMAIL) signs in with a fixed code
// (REVIEW_CODE, 6 digits). Set both only while a build is in review; without them this is off.
const LIMIT = 8;
let fails = { n: 0, since: 0 };

const account = () => {
  const email = process.env.REVIEW_EMAIL?.trim().toLowerCase();
  const code = process.env.REVIEW_CODE?.trim();
  return email && code && /^\d{6}$/.test(code) ? { email, code } : null;
};
const hash = (v: string) => createHash("sha256").update(v).digest();

export async function isReviewEmail(email: string) {
  const a = account();
  return !!a && email.trim().toLowerCase() === a.email;
}

export async function reviewSignIn(email: string, code: string) {
  const a = account();
  if (!a || !(await isReviewEmail(email))) return false;
  if (Date.now() - fails.since > 15 * 60_000) fails = { n: 0, since: Date.now() };
  if (fails.n >= LIMIT) return false;
  if (!timingSafeEqual(hash(code), hash(a.code))) {
    fails.n++;
    return false;
  }
  const { data } = await createServiceClient().auth.admin.generateLink({ type: "magiclink", email: a.email });
  if (!data?.properties) return false;
  const { error } = await (await createClient()).auth.verifyOtp({ token_hash: data.properties.hashed_token, type: "email" });
  return !error;
}

"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { isReviewEmail } from "./review-actions";
import { AUTH_PROVIDERS, isDemo, SITE_URL } from "@/lib/env";

// apple, google or email. Email sends a 6-digit code (the link in the same email works too).
// Store apps get email only: Google blocks its sign-in inside app web views.
export function SignInForm({ next, mode, native }: { next: string; mode: "login" | "create"; native: boolean }) {
  const has = (p: "apple" | "google") => !native && (isDemo || AUTH_PROVIDERS.includes(p));
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [showEmail, setShowEmail] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");

  const redirectTo = () => `${typeof window === "undefined" ? SITE_URL : window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function oauth(provider: "apple" | "google") {
    if (isDemo) return router.push(next);
    const { createClient } = await import("@/lib/supabase/client");
    await createClient().auth.signInWithOAuth({ provider, options: { redirectTo: redirectTo() } });
  }
  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const code = `/signin/code?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`;
    if (isDemo) return router.push(code);
    setState("sending");
    if (await isReviewEmail(email)) return router.push(code);
    const { createClient } = await import("@/lib/supabase/client");
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo(), shouldCreateUser: mode === "create", data: mode === "create" ? { is_adult: true } : undefined },
    });
    if (error) return setState("error");
    router.push(code);
  }

  return (
    <div className="mt-8 space-y-2.5">
      {has("apple") && <Button variant="dark" onClick={() => oauth("apple")}>continue with apple</Button>}
      {has("google") && <Button variant="secondary" onClick={() => oauth("google")}>continue with google</Button>}
      {!showEmail ? (
        <Button variant="secondary" onClick={() => setShowEmail(true)}>continue with email</Button>
      ) : (
        <form onSubmit={sendCode} className="anim-rise space-y-2.5 pt-2">
          <label className="t-label text-grey" htmlFor="email">email</label>
          <input id="email" type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="marta@studio.pt" className="h-12 w-full rounded-[12px] border border-line px-4 text-[15px] outline-none focus:border-cobalt" />
          <Button type="submit" disabled={state === "sending"}>{state === "sending" ? "sending…" : "send me a code"}</Button>
          {state === "error" && (
            <p className="t-small text-red">{mode === "login" ? "we couldn't find that account, or the code didn't send. try again." : "couldn't send the code. try again."}</p>
          )}
        </form>
      )}
    </div>
  );
}

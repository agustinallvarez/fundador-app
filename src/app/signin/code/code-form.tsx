"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { Button } from "@/components/ui/button";
import { isDemo } from "@/lib/env";
import { isReviewEmail, reviewSignIn } from "../review-actions";

export function CodeForm({ email, next }: { email: string; next: string }) {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [state, setState] = useState<"idle" | "checking" | "error">("idle");
  const [wait, setWait] = useState(30);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function verify(code: string) {
    setState("checking");
    if (isDemo) return router.push(next);
    let ok: boolean;
    if (await isReviewEmail(email)) ok = await reviewSignIn(email, code);
    else {
      const { createClient } = await import("@/lib/supabase/client");
      ok = !(await createClient().auth.verifyOtp({ email, token: code, type: "email" })).error;
    }
    if (!ok) {
      setState("error");
      setDigits(Array(6).fill(""));
      refs.current[0]?.focus();
      return;
    }
    // same post-sign-in routing as the magic link (age, returning user)
    router.replace(`/auth/callback?verified=1&next=${encodeURIComponent(next)}`);
  }

  function put(i: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      setDigits((d) => d.map((x, j) => (j === i ? "" : x)));
      return;
    }
    const nextDigits = [...digits];
    clean.slice(0, 6 - i).split("").forEach((c, k) => (nextDigits[i + k] = c)); // paste / autofill fills the rest
    setDigits(nextDigits);
    const focus = Math.min(5, i + clean.length);
    refs.current[focus]?.focus();
    if (nextDigits.every(Boolean)) verify(nextDigits.join(""));
  }

  async function resend() {
    setWait(30);
    if (isDemo) return;
    const { createClient } = await import("@/lib/supabase/client");
    await createClient().auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  }

  return (
    <div className="mt-8">
      <div className="flex gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            value={d}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`digit ${i + 1}`}
            maxLength={i === 0 ? 6 : 1}
            autoFocus={i === 0}
            onChange={(e) => put(i, e.target.value)}
            onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && refs.current[i - 1]?.focus()}
            className={clsx("h-14 w-12 rounded-[12px] border text-center text-[22px] outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt-tint", state === "error" ? "border-red" : d ? "border-line" : "border-line bg-fog")}
          />
        ))}
      </div>
      {state === "error" && <p className="t-small mt-3 text-red">that code didn&apos;t work. check the latest email.</p>}
      <p className="t-label mt-5 text-grey">{wait > 0 ? `resend code in 0:${String(wait).padStart(2, "0")}` : <button onClick={resend} className="text-cobalt">resend code</button>}</p>
      <Link href="/signin?mode=login" className="t-small mt-2 block text-cobalt">wrong email?</Link>
      <Button variant="secondary" className="mt-16" onClick={() => (window.location.href = "mailto:")} disabled={state === "checking"}>
        {state === "checking" ? "checking…" : "open mail app"}
      </Button>
    </div>
  );
}

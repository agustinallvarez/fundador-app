"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { isDemo, SITE_URL } from "@/lib/env";

export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const redirectTo = `${typeof window === "undefined" ? SITE_URL : window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function oauth(provider: "apple" | "google") {
    if (!adult) return;
    if (isDemo) return router.push(next);
    const { createClient } = await import("@/lib/supabase/client");
    await createClient().auth.signInWithOAuth({ provider, options: { redirectTo } });
  }
  async function magic(e: React.FormEvent) {
    e.preventDefault();
    if (!adult) return;
    if (isDemo) return router.push(next);
    setState("sending");
    const { createClient } = await import("@/lib/supabase/client");
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, data: { is_adult: true } } });
    setState(error ? "error" : "sent");
  }

  if (state === "sent") return <p className="t-body mt-8 rounded-card bg-cobalt-tint p-4 text-cobalt">check {email}. the link signs you in.</p>;

  return (
    <div className="mt-8 space-y-2.5">
      <label className="mb-4 flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="size-4 accent-cobalt" />
        i&apos;m 18 or older
      </label>
      <Button variant="dark" disabled={!adult} onClick={() => oauth("apple")}>continue with apple</Button>
      <Button variant="secondary" disabled={!adult} onClick={() => oauth("google")}>continue with google</Button>
      <div className="flex items-center gap-3 py-2"><span className="h-px flex-1 bg-line" /><span className="t-label text-grey">or</span><span className="h-px flex-1 bg-line" /></div>
      <form onSubmit={magic} className="space-y-2.5">
        <label className="t-label text-grey" htmlFor="email">email</label>
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="marta@studio.pt" className="h-12 w-full rounded-[12px] border border-line px-4 text-[15px] outline-none focus:border-cobalt" />
        <Button type="submit" disabled={!adult || state === "sending"}>{state === "sending" ? "sending…" : "continue with email"}</Button>
        {state === "error" && <p className="t-small text-red">couldn&apos;t send the link. try again.</p>}
      </form>
    </div>
  );
}

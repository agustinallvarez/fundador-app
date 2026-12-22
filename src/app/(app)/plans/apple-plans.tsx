"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { Button } from "@/components/ui/button";
import { APPLE_PRODUCTS, type AppleTier } from "@/lib/billing/apple-products";
import { Store, syncPurchases, type StoreProduct } from "@/lib/store";

export type ApplePlan = { tier: AppleTier; blurb: string; features: string[]; current: boolean };

/** iPhone paywall: same cards as the web, prices and trial straight from the App Store. */
export function ApplePlans({ plans, preselect, userId, next }: { plans: ApplePlan[]; preselect: AppleTier; userId: string; next: string }) {
  const router = useRouter();
  const [tier, setTier] = useState<AppleTier>(preselect);
  const [products, setProducts] = useState<Record<string, StoreProduct> | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const sel = plans.find((p) => p.tier === tier) ?? plans[0];
  const product = products?.[APPLE_PRODUCTS[sel.tier]];

  useEffect(() => {
    Store.products({ ids: Object.values(APPLE_PRODUCTS) })
      .then(({ products: list }) => {
        setProducts(Object.fromEntries(list.map((p) => [p.id, p])));
        if (!list.length) setNote("the app store isn't answering. try again in a minute.");
      })
      .catch(() => { setProducts({}); setNote("the app store isn't answering. try again in a minute."); });
  }, []);

  async function run(job: () => Promise<string | null>) {
    setBusy(true);
    setNote(null);
    try {
      setNote(await job());
    } catch {
      setNote("something didn't go through. if you were charged, tap restore purchases.");
    }
    setBusy(false);
  }
  const done = () => { router.replace(next); router.refresh(); return null; };

  const buy = () => run(async () => {
    const r = await Store.purchase({ id: APPLE_PRODUCTS[sel.tier], userId });
    if (r.status === "pending") return "waiting for approval. your plan opens as soon as it's approved.";
    if (r.status !== "purchased" || !r.id) return null;
    return (await syncPurchases([r.id])) ? done() : "this apple id already pays for another fundador account. sign in with that one.";
  });
  const restore = () => run(async () => {
    const { ids } = await Store.restore();
    if (!ids.length) return "no active subscription on this apple id.";
    return (await syncPurchases(ids)) ? done() : "that subscription belongs to another fundador account. sign in with that one.";
  });

  return (
    <>
      <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="plans">
        {plans.map((p) => (
          <button key={p.tier} role="radio" aria-checked={tier === p.tier} onClick={() => setTier(p.tier)}
            className={clsx("flex w-full items-center rounded-card border p-4 text-left transition-colors", tier === p.tier ? "border-cobalt bg-white ring-1 ring-cobalt" : "border-line")}>
            <div className="flex-1">
              <p className="text-[15px] font-medium">{p.tier}{p.current && <span className="t-label ml-2 rounded-pill bg-fog px-2 py-0.5 text-grey">your plan</span>}</p>
              <p className="t-label mt-0.5 text-grey">{p.blurb}</p>
            </div>
            <p className="text-right text-[22px] font-medium tracking-tight">{products?.[APPLE_PRODUCTS[p.tier]]?.price ?? "···"}<span className="t-label ml-1 text-grey">/mo</span></p>
          </button>
        ))}
      </div>
      <ul className="t-small mt-4 space-y-1 text-grey">{sel.features.map((f) => <li key={f}>· {f}</li>)}</ul>
      <Button className="mt-6" disabled={busy || !product || sel.current} onClick={buy}>
        {busy ? "one sec…" : sel.current ? "this is your plan" : product?.trialDays ? `start ${product.trialDays} days free` : `start ${sel.tier}`}
      </Button>
      {note && <p role="alert" className="t-small mt-3 text-center text-red">{note}</p>}
      <p className="t-label mt-3 text-center text-grey">
        {product?.trialDays ? `free for ${product.trialDays} days, then ` : ""}{product ? `${product.price} a month, ` : ""}charged to your apple id. renews every month until you cancel, at least 24 hours before it renews, in settings.
      </p>
      <p className="t-label mt-4 flex justify-center gap-4 text-grey">
        <button onClick={restore} disabled={busy} className="underline">restore purchases</button>
        <Link href="/terms" className="underline">terms</Link>
        <Link href="/privacy" className="underline">privacy</Link>
      </p>
    </>
  );
}

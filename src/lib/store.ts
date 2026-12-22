"use client";
import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";

// Bridge to ios/App/App/StorePlugin.swift (StoreKit 2). iPhone only.
export interface StoreProduct { id: string; price: string; trialDays?: number }
interface StorePlugin {
  products(o: { ids: string[] }): Promise<{ products: StoreProduct[] }>;
  purchase(o: { id: string; userId: string }): Promise<{ status: "purchased" | "pending" | "cancelled"; id?: string }>;
  unfinished(): Promise<{ ids: string[] }>;
  restore(): Promise<{ ids: string[] }>;
  finish(o: { id: string }): Promise<void>;
  manage(): Promise<void>;
  addListener(event: "transaction", fn: (t: { id: string }) => void): Promise<PluginListenerHandle>;
}
export const Store = registerPlugin<StorePlugin>("Store");

/** Tell the server, then close the transactions. If the server fails they stay open and we retry on the next launch. */
export async function syncPurchases(ids: string[]) {
  if (!ids.length) return false;
  const res = await fetch("/api/apple/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: ids.slice(0, 10) }) });
  if (!res.ok) throw new Error(`sync ${res.status}`);
  const { ok } = (await res.json()) as { ok: boolean };
  if (ok) await Promise.all(ids.map((id) => Store.finish({ id })));
  return ok;
}

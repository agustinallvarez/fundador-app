"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isDemo } from "@/lib/env";

/**
 * Re-renders the current screen when a row changes in Supabase (realtime).
 * In demo mode it polls instead, so two tabs still feel live.
 * e.g. <LiveRefresh table="notifications" filter={`user_id=eq.${id}`} />
 */
export function LiveRefresh({ table, filter, pollMs = 8000 }: { table: string; filter?: string; pollMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (isDemo) {
      if (!pollMs) return;
      const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), pollMs);
      return () => clearInterval(t);
    }
    let off = () => {};
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const { createClient } = await import("@/lib/supabase/client");
      const sb = createClient();
      const ch = sb
        .channel(`live:${table}:${filter ?? "all"}`)
        .on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, () => {
          clearTimeout(timer);
          timer = setTimeout(() => router.refresh(), 250); // batch bursts
        })
        .subscribe();
      off = () => void sb.removeChannel(ch);
    })();
    return () => {
      clearTimeout(timer);
      off();
    };
  }, [table, filter, pollMs, router]);
  return null;
}

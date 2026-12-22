"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Store } from "@/lib/store";

/** Opens Apple's own sheet to change or cancel; the webhook brings the result back. */
export function AppleManage() {
  const router = useRouter();
  return <Button type="button" variant="secondary" className="mt-6" onClick={() => Store.manage().then(() => router.refresh()).catch(() => { window.location.href = "https://apps.apple.com/account/subscriptions"; })}>manage or cancel subscription</Button>;
}

"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ShareSeal({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary" className="mt-8"
      onClick={async () => {
        const url = window.location.href;
        if (navigator.share) await navigator.share({ title, url }).catch(() => {});
        else {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }
      }}
    >
      {copied ? "link copied" : "share seal"}
    </Button>
  );
}

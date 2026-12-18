"use client";
import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(`https://${url}`); setCopied(true); }} className="mt-2 flex h-12 w-full items-center justify-between rounded-[12px] bg-fog px-4 text-[14px]">
      {url}<span className="t-label text-cobalt">{copied ? "copied" : "copy"}</span>
    </button>
  );
}

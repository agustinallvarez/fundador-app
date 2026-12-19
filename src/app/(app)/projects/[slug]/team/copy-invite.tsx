"use client";
import { useState } from "react";

export function CopyInvite({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <button onClick={async () => { await navigator.clipboard?.writeText(`${window.location.origin}/j/${code}`); setDone(true); setTimeout(() => setDone(false), 1600); }}
      className="t-label rounded-pill bg-cobalt-tint px-2.5 py-1 text-cobalt">{done ? "copied" : "copy"}</button>
  );
}

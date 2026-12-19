"use client";
import { useTransition } from "react";
import { castVote } from "../../../actions";
import { Button } from "@/components/ui/button";

export function VoteButtons({ slug, yesLabel }: { slug: string; yesLabel: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <Button disabled={pending} onClick={() => start(() => castVote(slug, true))}>{yesLabel}</Button>
      <Button disabled={pending} variant="secondary" onClick={() => { if (confirm("saying no means you step out and keep your vested part. continue?")) start(() => castVote(slug, false)); }}>no, i&apos;ll step out</Button>
    </div>
  );
}

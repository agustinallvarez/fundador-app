"use client";
import { useState, useTransition } from "react";
import { joinIdea } from "@/app/actions";
import { Button } from "@/components/ui/button";

const MESSAGES = {
  project_cap: "you're at your plan's limit of active teams. finish one or move to founder.",
  spot_taken: "someone just took this spot. fundi will show you the closest ideas.",
  plan_required: "pick a plan to join.",
};

export function JoinButton({ slug, skill }: { slug: string; skill: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button disabled={pending} onClick={() => start(async () => {
        const res = await joinIdea(slug, skill);
        if (res && !res.ok) setError(MESSAGES[res.reason]);
      })}>
        {pending ? "joining…" : `join as ${skill}`}
      </Button>
      {error && <p className="t-small mt-3 text-center text-red">{error}</p>}
    </>
  );
}

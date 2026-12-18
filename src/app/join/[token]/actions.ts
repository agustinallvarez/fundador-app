"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/data";
import { claimInvite, requeue } from "@/lib/waitlist/invites";

export async function claim(token: string) {
  const viewer = await db.viewer();
  if (!viewer) redirect(`/signin?next=${encodeURIComponent(`/join/${token}`)}`);
  const state = await claimInvite(token, viewer.id);
  redirect(state === "claimed" ? (viewer.onboarded ? "/discover?welcome=1" : "/onboarding") : `/join/${token}`);
}

export async function backInLine(token: string) {
  await requeue(token);
  redirect(`/join/${token}?requeued=1`);
}

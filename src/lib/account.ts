import "server-only";
import { createServiceClient } from "./supabase/server";
import { isAppleSub } from "./billing/apple-products";
import { stripe, stripeConfigured } from "./billing/stripe";

const must = <T extends { error: { message: string } | null }>(r: T, step: string) => {
  if (r.error) throw new Error(`delete account · ${step}: ${r.error.message}`);
  return r;
};

/**
 * Delete a member for good: subscription, content and sign-in. A team that still has people
 * keeps going: the longest-standing member becomes the leader. Solo ideas go with the account.
 * Safe to run again if a step fails halfway; the sign-in is removed last.
 */
export async function deleteAccount(userId: string, email: string | null) {
  const sb = createServiceClient();

  // 1. stop billing first: never delete someone we'd keep charging
  const { data: subs } = must(await sb.from("subscriptions").select("id").eq("user_id", userId).neq("status", "canceled"), "subscriptions");
  // only the member can cancel an Apple subscription; the delete page tells them
  const web = subs?.filter((s) => !isAppleSub(s.id)) ?? [];
  if (web.length) {
    if (!stripeConfigured()) throw new Error("delete account · stripe not configured");
    for (const s of web) {
      const sub = await stripe().subscriptions.retrieve(s.id);
      if (sub.status !== "canceled" && sub.status !== "incomplete_expired") await stripe().subscriptions.cancel(s.id);
    }
  }

  // 2. ideas they lead: hand over to the team, or delete when nobody else is in
  const { data: ideas } = must(await sb.from("ideas").select("id").eq("owner_id", userId), "ideas");
  for (const idea of ideas ?? []) {
    const { data: heirs } = must(await sb.from("memberships").select("user_id").eq("idea_id", idea.id).is("left_at", null)
      .neq("user_id", userId).order("joined_at").limit(1), "members");
    const heir = heirs?.[0]?.user_id;
    if (!heir) {
      must(await sb.from("ideas").delete().eq("id", idea.id), "idea");
      continue;
    }
    must(await sb.from("ideas").update({ owner_id: heir }).eq("id", idea.id), "new leader");
    must(await sb.from("memberships").update({ role: "idea" }).eq("idea_id", idea.id).eq("user_id", heir), "new leader role");
    must(await sb.from("tasks").update({ owner_id: heir }).eq("idea_id", idea.id).eq("owner_id", userId).neq("status", "done"), "tasks");
  }

  // 3. teams they joined: the spot opens again and open tasks go to the leader
  const { data: teams } = must(await sb.from("memberships").select("idea_id, idea:ideas(owner_id, status)").eq("user_id", userId).is("left_at", null), "teams");
  for (const t of (teams ?? []) as unknown as { idea_id: string; idea: { owner_id: string; status: string } | null }[]) {
    if (!t.idea || t.idea.owner_id === userId) continue;
    must(await sb.from("tasks").update({ owner_id: t.idea.owner_id }).eq("idea_id", t.idea_id).eq("owner_id", userId).neq("status", "done"), "tasks");
    if (t.idea.status === "forming") must(await sb.from("ideas").update({ status: "open" }).eq("id", t.idea_id), "idea status");
  }
  must(await sb.from("idea_spots").update({ filled_by: null, filled_at: null }).eq("filled_by", userId), "spots");

  // 4. rows that wouldn't go with the profile (a message without a user would read as fundi's)
  must(await sb.from("messages").delete().eq("user_id", userId), "messages");
  must(await sb.from("next_votes").delete().eq("proposed_by", userId), "votes");
  const codes = new Set<string>();
  for (const [col, val] of [["user_id", userId], ["email", email?.toLowerCase()]] as const) {
    if (!val) continue;
    const { data } = must(await sb.from("waitlist").select("ref_code").eq(col, val), "waitlist");
    data?.forEach((w) => codes.add(w.ref_code));
  }
  if (codes.size) {
    must(await sb.from("waitlist").update({ referred_by: null }).in("referred_by", [...codes]), "referrals");
    must(await sb.from("waitlist").delete().in("ref_code", [...codes]), "waitlist");
  }

  // 5. the sign-in; the profile and everything tied to it cascade
  must(await sb.auth.admin.deleteUser(userId), "user");
}

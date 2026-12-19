-- API grants for the tables and functions added by 0005–0008 (same rule as 0004:
-- newer Supabase projects don't open new tables to the API roles by default).
-- RLS policies in each migration still decide which rows a member sees.
-- Don't use "on all tables" here: it would re-open columns 0004 and 0007 keep closed.

-- server-side code (webhooks, cron, waitlist, fundi runner) runs as service_role
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on function
  waitlist_join(text, skill[], hours_band, text, text, skill[]),
  waitlist_open_wave(int, boolean),
  waitlist_expire_invites(),
  waitlist_requeue(text),
  waitlist_claim(text, uuid),
  award_seal(uuid, text, uuid),
  notify_user(uuid, notif_kind, text, text, text, uuid, uuid, fundi_kind),
  team_note(uuid, text),
  billing_expire_grace()
to service_role;

-- signed-in members
grant select, insert, update, delete on
  join_requests, spot_invites, demo_slots, next_votes, next_ballots,   -- 0006 projects
  notification_prefs, push_subscriptions,                              -- 0007 inbox
  idea_roadmaps, fundi_interviews, idea_fundi_settings, fundi_asks     -- 0008 fundi
to authenticated;
grant select on badges, nudges, idea_equity to authenticated;
grant update (seen_at) on badges, nudges to authenticated;            -- same as 0007
grant update (last_seen_at) on profiles to authenticated;             -- returning sign-in (0007)
grant usage, select on all sequences in schema public to authenticated;
-- recovery_requests stays service-only

-- join_idea was dropped and re-created in 0006, so its grant from 0004 is gone
grant execute on function
  is_member(uuid), current_plan(), is_leader(uuid), is_blocked_between(uuid, uuid),
  join_idea(uuid, skill), decide_request(uuid, boolean), remove_member(uuid, uuid, text),
  pause_idea(uuid, int, text), resume_idea(uuid), close_idea(uuid, text),
  book_demo_slot(uuid, time), propose_next(uuid, next_choice), cast_vote(uuid, boolean),
  team_problem(uuid, text, text)
to authenticated;

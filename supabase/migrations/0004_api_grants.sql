-- Newer Supabase projects don't grant table access to the API roles by default.
-- RLS (0001) still decides which rows each member sees; these grants only open the doors.

grant usage on schema public to anon, authenticated, service_role;

-- server-side code (webhooks, waitlist, cron) runs as service_role
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on function waitlist_join(text, skill[], hours_band, text, text) to service_role;
grant execute on function billing_expire_grace() to service_role;

-- signed-in members: RLS policies filter every table
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function is_member(uuid), current_plan(), join_idea(uuid, skill) to authenticated;
-- billing columns stay service-only (same rule as 0003)
revoke update on profiles from authenticated;
grant update (handle, name, avatar_url, city, bio, skills, hours, is_adult, onboarded_at) on profiles to authenticated;
revoke insert, update, delete on subscriptions, stripe_events from authenticated;
revoke all on stripe_events from authenticated;

-- logged-out visitors: only public season dates
grant select on seasons to anon;

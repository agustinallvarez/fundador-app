-- Fundador AI · security pass before going live (2026-12-20).
-- Each block closes something a signed-in member could do straight against the API
-- (the anon/publishable key is public, and anyone can sign up).

-- ───────── 1. waitlist emails
-- waitlist_positions is a view, and views run with their owner's rights, so the
-- 0004 "select on all tables" grant let any signed-in member list every email on the
-- waitlist. Only server code reads the view now; members get their own place from a function.
revoke all on waitlist_positions from anon, authenticated;
grant select on waitlist_positions to service_role;

create or replace function my_waitlist_place() returns int
language sql stable security definer set search_path = public as $$
  select wp.place::int from waitlist_positions wp where wp.user_id = auth.uid() limit 1
$$;
revoke all on function my_waitlist_place() from public, anon;
grant execute on function my_waitlist_place() to authenticated;

-- ───────── 2. private profile columns
-- profiles are readable by every member (names and avatars on cards), but the email copy,
-- the Stripe customer id and the trial flag are only for server code.
revoke select on profiles from anon, authenticated;
grant select (id, handle, name, avatar_url, city, bio, skills, hours, is_adult, onboarded_at,
              plan, founding_number, created_at, last_seen_at) on profiles to authenticated;

-- ───────── 3. memberships
-- "leave yourself" let a member update every column of their own row, idea_id included:
-- moving that row into any other team gave access to its chat and tasks without a spot,
-- a plan or the leader's ok. Leaving goes through remove_member(); the only direct
-- update left is the leader changing someone's role (skill).
drop policy if exists "leave yourself" on memberships;
drop policy if exists "leader edits memberships" on memberships;
create policy "leader edits memberships" on memberships for update to authenticated
  using (is_leader(idea_id)) with check (is_leader(idea_id));
revoke insert, update, delete on memberships from authenticated, anon;
grant update (skill) on memberships to authenticated;

-- ───────── 4. leader edits on ideas and spots
-- the owner could also rewrite status, pause days, season or the invite code directly.
-- Those go through pause_idea / close_idea / join_idea; the edit screen only needs these.
revoke update on ideas from authenticated, anon;
grant update (title, pitch, city, remote_ok, approval, edited_at) on ideas to authenticated;
revoke update on idea_spots from authenticated, anon;
grant update (skill) on idea_spots to authenticated;

-- fundi cards: members only mark them done
revoke update on fundi_events from authenticated, anon;
grant update (resolved_at, payload) on fundi_events to authenticated;

-- ───────── 5. functions open to everyone by default
-- Postgres grants execute to PUBLIC on new functions; the ones below act on auth.uid(),
-- so anon calls failed anyway, but keep them closed to signed-out callers.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and p.prokind = 'f'
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
  end loop;
end $$;

-- cast_vote didn't check membership (the vote flow is leaving the app, keep it safe meanwhile)
do $$
begin
  if exists (select 1 from pg_proc where proname = 'cast_vote') then
    execute $f$
      create or replace function cast_vote(p_idea uuid, p_yes boolean) returns void
      language plpgsql security definer set search_path = public as $b$
      declare v next_votes;
      begin
        if not is_member(p_idea) then raise exception 'not_member'; end if;
        select * into v from next_votes where idea_id = p_idea order by created_at desc limit 1;
        if v is null or v.closes_at < now() then raise exception 'closed'; end if;
        insert into next_ballots (vote_id, user_id, yes) values (v.id, auth.uid(), p_yes)
          on conflict (vote_id, user_id) do update set yes = excluded.yes;
        if not p_yes then perform remove_member(p_idea, auth.uid(), 'left'); end if;
      end $b$;
    $f$;
    revoke execute on function cast_vote(uuid, boolean) from public, anon;
  end if;
end $$;

-- ───────── 6. check-ins: sending again the same week updates your own one
-- (there was no update policy, so the second send of a week failed without a word)
drop policy if exists "own checkin update" on checkins;
create policy "own checkin update" on checkins for update to authenticated
  using (user_id = auth.uid() and is_member(idea_id)) with check (user_id = auth.uid() and is_member(idea_id));

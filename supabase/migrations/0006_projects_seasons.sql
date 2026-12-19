-- Fundador AI · projects module: season calendar, leader tools, demo day,
-- after demo day and safety. Rules mirror src/lib/season.ts and src/lib/projects/rules.ts.

-- ───────────────────────── season calendar: up to 12 weeks to build, demo day around week 16
alter table seasons alter column weeks set default 12;
alter table seasons add column if not exists demo_day_week int not null default 16 check (demo_day_week between 12 and 16);
alter table seasons add column if not exists demo_starts_at time not null default '18:00';
alter table seasons add column if not exists demo_tz text not null default 'Europe/Lisbon';

alter table tasks drop constraint if exists tasks_week_check;
alter table tasks add constraint tasks_week_check check (week between 1 and 16);
alter table checkins add constraint checkins_week_check check (week between 1 and 16);

-- ───────────────────────── leader tools on ideas
alter table ideas add column if not exists approval boolean not null default false;   -- leader picks who joins
alter table ideas add column if not exists paused_until timestamptz;
alter table ideas add column if not exists paused_days int not null default 0 check (paused_days between 0 and 14);
alter table ideas add column if not exists pause_note text;
alter table ideas add column if not exists closed_at timestamptz;
alter table ideas add column if not exists close_note text;
alter table ideas add column if not exists edited_at timestamptz;
alter table ideas add column if not exists invite_code text unique default substr(md5(random()::text), 1, 6);

-- departed members keep what they vested, week by week over 12 weeks
alter table memberships add column if not exists vested_weeks int;
alter table memberships add column if not exists vested_pct numeric(5,1);
alter table memberships add column if not exists leave_reason text check (leave_reason in ('no_show','not_fit','agreed','other','left'));

-- equity: owners split equally what departed members didn't vest
create or replace view idea_equity as
  select idea_id,
         count(*) filter (where left_at is null) as owners,
         round((100.0 - coalesce(sum(vested_pct) filter (where left_at is not null), 0))
               / nullif(count(*) filter (where left_at is null), 0), 1) as pct_each
  from memberships group by idea_id;

-- ───────────────────────── who wants to join (founder ideas with approval on)
create type join_request_status as enum ('pending','accepted','passed','expired');
create table join_requests (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  skill skill not null,
  fit int,
  status join_request_status not null default 'pending',
  expires_at timestamptz not null default now() + interval '3 days',
  created_at timestamptz not null default now(),
  unique (idea_id, user_id)
);
create table spot_invites (
  idea_id uuid not null references ideas on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (idea_id, user_id)
);

-- ───────────────────────── demo day: one 5-minute slot per team
create table demo_slots (
  season_id int not null references seasons on delete cascade,
  starts_at time not null,
  idea_id uuid not null references ideas on delete cascade,
  primary key (season_id, starts_at),
  unique (season_id, idea_id)
);

-- ───────────────────────── after demo day: propose + vote (majority wins, ties keep building)
create type next_choice as enum ('keep','outside','archive');
create table next_votes (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas on delete cascade,
  season_id int references seasons,
  choice next_choice not null,
  proposed_by uuid not null references profiles,
  closes_at timestamptz not null default now() + interval '48 hours',
  result text check (result in ('passed','failed')),
  created_at timestamptz not null default now(),
  unique (idea_id, season_id)
);
create table next_ballots (
  vote_id uuid not null references next_votes on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  yes boolean not null,
  created_at timestamptz not null default now(),
  primary key (vote_id, user_id)
);

-- ───────────────────────── safety
alter table reports add column if not exists target_message uuid references messages on delete set null;
alter table reports add column if not exists details text;
alter table reports add column if not exists ref serial;
alter table reports add column if not exists status text not null default 'open' check (status in ('open','reviewing','closed'));
alter table reports add constraint reports_reason_check check (reason in ('spam','harassment','money','stolen','minor','other'));

create or replace function is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (user_id = a and blocked_id = b) or (user_id = b and blocked_id = a))
$$;

-- blocked people can't see your ideas (and you don't see theirs)
drop policy if exists "ideas readable" on ideas;
create policy "ideas readable" on ideas for select to authenticated
  using ((status <> 'draft' or owner_id = auth.uid()) and not is_blocked_between(auth.uid(), owner_id));
-- blocked people can't message you: chat hides messages from people you blocked
drop policy if exists "team reads chat" on messages;
create policy "team reads chat" on messages for select to authenticated
  using (is_member(idea_id) and (user_id is null or not exists (select 1 from blocks where user_id = auth.uid() and blocked_id = messages.user_id)));

-- ───────────────────────── helpers
create or replace function is_leader(p_idea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ideas where id = p_idea and owner_id = auth.uid())
$$;

create or replace function team_note(p_idea uuid, p_body text) returns void
language sql security definer set search_path = public as $$
  insert into messages (idea_id, user_id, body) values (p_idea, null, p_body)
$$;
revoke all on function team_note from public, anon, authenticated;

-- join an idea: plan + cap + spot + blocks; approval ideas become a request
drop function if exists join_idea(uuid, skill);
create function join_idea(p_idea uuid, p_skill skill) returns text
language plpgsql security definer set search_path = public as $$
declare v_plan plan_tier; v_active int; v_cap int; v_spot uuid; v_idea ideas;
begin
  select plan into v_plan from profiles where id = auth.uid();
  if v_plan = 'none' then raise exception 'plan_required'; end if;
  select * into v_idea from ideas where id = p_idea;
  if v_idea is null or is_blocked_between(auth.uid(), v_idea.owner_id) then raise exception 'spot_taken'; end if;
  select count(*) into v_active from memberships m join ideas i on i.id = m.idea_id
    where m.user_id = auth.uid() and m.left_at is null and i.status in ('open','forming','active');
  v_cap := case v_plan when 'builder' then 3 when 'founder' then 10 else 1000 end;
  if v_active >= v_cap then raise exception 'project_cap'; end if;
  if v_idea.approval then
    if not exists (select 1 from idea_spots where idea_id = p_idea and skill = p_skill and filled_by is null) then raise exception 'spot_taken'; end if;
    insert into join_requests (idea_id, user_id, skill) values (p_idea, auth.uid(), p_skill)
      on conflict (idea_id, user_id) do update set skill = excluded.skill, status = 'pending', expires_at = now() + interval '3 days';
    return 'requested';
  end if;
  select id into v_spot from idea_spots
    where idea_id = p_idea and skill = p_skill and filled_by is null limit 1 for update skip locked;
  if v_spot is null then raise exception 'spot_taken'; end if;
  update idea_spots set filled_by = auth.uid(), filled_at = now() where id = v_spot;
  insert into memberships (idea_id, user_id, role, skill) values (p_idea, auth.uid(), 'member', p_skill)
    on conflict (idea_id, user_id) do update set left_at = null, skill = excluded.skill, joined_at = now(), vested_pct = null, vested_weeks = null;
  if not exists (select 1 from idea_spots where idea_id = p_idea and filled_by is null) then
    update ideas set status = 'forming' where id = p_idea and status = 'open';
  end if;
  return 'joined';
end $$;

-- leader answers a request
create or replace function decide_request(p_request uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r join_requests; v_spot uuid;
begin
  select * into r from join_requests where id = p_request and status = 'pending' for update;
  if r is null then raise exception 'spot_taken'; end if;
  if not exists (select 1 from ideas where id = r.idea_id and owner_id = auth.uid()) then raise exception 'not_leader'; end if;
  if not p_accept then update join_requests set status = 'passed' where id = r.id; return; end if;
  select id into v_spot from idea_spots where idea_id = r.idea_id and skill = r.skill and filled_by is null limit 1 for update;
  if v_spot is null then raise exception 'spot_taken'; end if;
  update idea_spots set filled_by = r.user_id, filled_at = now() where id = v_spot;
  insert into memberships (idea_id, user_id, role, skill) values (r.idea_id, r.user_id, 'member', r.skill)
    on conflict (idea_id, user_id) do update set left_at = null, skill = excluded.skill, joined_at = now(), vested_pct = null, vested_weeks = null;
  update join_requests set status = 'accepted' where id = r.id;
  if not exists (select 1 from idea_spots where idea_id = r.idea_id and skill = r.skill and filled_by is null) then
    update join_requests set status = 'passed' where idea_id = r.idea_id and skill = r.skill and status = 'pending';
  end if;
  if not exists (select 1 from idea_spots where idea_id = r.idea_id and filled_by is null) then
    update ideas set status = 'forming' where id = r.idea_id and status = 'open';
  end if;
end $$;

-- remove someone (leader) or leave (self): they keep the weeks they vested, the spot reopens
create or replace function remove_member(p_idea uuid, p_user uuid, p_reason text) returns table (vested_weeks int, vested_pct numeric)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare m memberships; v_idea ideas; v_owners int; v_kept numeric; v_each numeric; v_weeks int; v_pct numeric;
begin
  select * into v_idea from ideas where id = p_idea;
  if p_user <> auth.uid() and v_idea.owner_id <> auth.uid() then raise exception 'not_leader'; end if;
  select * into m from memberships where idea_id = p_idea and user_id = p_user and left_at is null for update;
  if m is null or m.role = 'idea' then raise exception 'not_member'; end if;
  select count(*) filter (where left_at is null), coalesce(sum(vested_pct) filter (where left_at is not null), 0)
    into v_owners, v_kept from memberships where idea_id = p_idea;
  v_each := (100 - v_kept) / v_owners;
  v_weeks := least(12, greatest(0, floor((extract(epoch from now() - m.joined_at) / 86400 - v_idea.paused_days) / 7)))::int;
  v_pct := round(v_each * v_weeks / 12, 1);
  update memberships set left_at = now(), vested_weeks = v_weeks, vested_pct = v_pct, leave_reason = coalesce(p_reason, 'left')
    where idea_id = p_idea and user_id = p_user;
  update idea_spots set filled_by = null, filled_at = null where idea_id = p_idea and filled_by = p_user;
  update ideas set status = 'open' where id = p_idea and status = 'forming';
  update tasks set owner_id = v_idea.owner_id where idea_id = p_idea and owner_id = p_user and status <> 'done';
  perform team_note(p_idea, format('a teammate left and keeps %s%% (%s of 12 weeks vested). the spot is open again.', v_pct, v_weeks));
  return query select v_weeks, v_pct;
end $$;

-- pause up to 2 weeks per season in total; every open date moves with it
create or replace function pause_idea(p_idea uuid, p_weeks int, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_idea ideas;
begin
  select * into v_idea from ideas where id = p_idea and owner_id = auth.uid() for update;
  if v_idea is null then raise exception 'not_leader'; end if;
  if p_weeks not in (1, 2) or v_idea.paused_days + p_weeks * 7 > 14 then raise exception 'limit'; end if;
  update ideas set paused_days = paused_days + p_weeks * 7, paused_until = now() + make_interval(days => p_weeks * 7),
    pause_note = nullif(trim(p_note), '') where id = p_idea;
  update tasks set due_on = due_on + p_weeks * 7 where idea_id = p_idea and status = 'todo' and due_on is not null;
  perform team_note(p_idea, format('paused for %s week(s). the season clock stops for this team.', p_weeks));
end $$;

create or replace function resume_idea(p_idea uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update ideas set paused_days = greatest(0, paused_days - greatest(0, ceil(extract(epoch from paused_until - now()) / 86400))::int),
    paused_until = null where id = p_idea and owner_id = auth.uid() and paused_until is not null;
end $$;

create or replace function close_idea(p_idea uuid, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update ideas set status = 'archived', closed_at = now(), close_note = nullif(trim(p_note), '')
    where id = p_idea and owner_id = auth.uid();
  if not found then raise exception 'not_leader'; end if;
  perform team_note(p_idea, 'the project was closed. everyone keeps their seals and vested parts.');
end $$;

-- book (or move) a demo day slot until week 14
create or replace function book_demo_slot(p_idea uuid, p_time time) returns void
language plpgsql security definer set search_path = public as $$
declare v_season seasons; v_idea ideas; v_week int;
begin
  if not is_member(p_idea) then raise exception 'not_member'; end if;
  select * into v_idea from ideas where id = p_idea;
  select * into v_season from seasons where id = v_idea.season_id;
  v_week := floor(((current_date - v_season.starts_on) - v_idea.paused_days) / 7.0) + 1;
  if v_week > 14 then raise exception 'locked'; end if;
  delete from demo_slots where season_id = v_season.id and idea_id = p_idea;
  insert into demo_slots (season_id, starts_at, idea_id) values (v_season.id, p_time, p_idea);
exception when unique_violation then raise exception 'taken';
end $$;

-- propose what's next; only one open vote per season
create or replace function propose_next(p_idea uuid, p_choice next_choice) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not is_member(p_idea) then raise exception 'not_member'; end if;
  insert into next_votes (idea_id, season_id, choice, proposed_by)
    values (p_idea, (select season_id from ideas where id = p_idea), p_choice, auth.uid())
    on conflict (idea_id, season_id) do update set choice = excluded.choice, proposed_by = excluded.proposed_by,
      closes_at = now() + interval '48 hours', result = null
    returning id into v_id;
  delete from next_ballots where vote_id = v_id;
  insert into next_ballots (vote_id, user_id, yes) values (v_id, auth.uid(), true);
end $$;

-- each owner says yes or no within 48 h; who says no leaves with their vested part
create or replace function cast_vote(p_idea uuid, p_yes boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v next_votes;
begin
  select * into v from next_votes where idea_id = p_idea order by created_at desc limit 1;
  if v is null or v.closes_at < now() then raise exception 'closed'; end if;
  insert into next_ballots (vote_id, user_id, yes) values (v.id, auth.uid(), p_yes)
    on conflict (vote_id, user_id) do update set yes = excluded.yes;
  if not p_yes then perform remove_member(p_idea, auth.uid(), 'left'); end if;
end $$;

-- "something's off in my team": private to fundi + our team
create or replace function team_problem(p_idea uuid, p_kind text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_idea) then raise exception 'not_member'; end if;
  insert into fundi_events (idea_id, user_id, kind, title, body, payload, needs_action)
  values (p_idea, auth.uid(), 'nudge', 'private · team', coalesce(nullif(trim(p_note), ''), 'thanks for telling me. i''ll check in quietly.'),
          jsonb_build_object('problem', p_kind, 'private', true), true);
end $$;

-- ───────────────────────── RLS for new tables
alter table join_requests enable row level security;
alter table spot_invites enable row level security;
alter table demo_slots enable row level security;
alter table next_votes enable row level security;
alter table next_ballots enable row level security;

create policy "requests: mine or my idea" on join_requests for select to authenticated
  using (user_id = auth.uid() or is_leader(idea_id));
create policy "invites: leader" on spot_invites for all to authenticated using (is_leader(idea_id)) with check (is_leader(idea_id));
create policy "invites: mine" on spot_invites for select to authenticated using (user_id = auth.uid());
create policy "slots readable" on demo_slots for select to authenticated using (true);
create policy "team reads votes" on next_votes for select to authenticated using (is_member(idea_id) or is_leader(idea_id));
create policy "team reads ballots" on next_ballots for select to authenticated
  using (exists (select 1 from next_votes v where v.id = vote_id and (is_member(v.idea_id) or is_leader(v.idea_id))));
create policy "leader edits memberships" on memberships for update to authenticated using (is_leader(idea_id));
create policy "own reports" on reports for select to authenticated using (reporter_id = auth.uid());

alter publication supabase_realtime add table join_requests, demo_slots, next_ballots;

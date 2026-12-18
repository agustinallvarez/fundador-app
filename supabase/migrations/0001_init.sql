-- Fundador AI · v1 schema
-- Conventions: snake_case, uuid ids, timestamptz, RLS on every table.
-- Business rules live in /src/lib/plans.ts and are mirrored here where they protect data.

create extension if not exists "pgcrypto";

-- ───────────────────────── enums
create type skill as enum ('design','development','growth','product','operations','sales','content','data');
create type hours_band as enum ('3-5','6-10','10+');
create type plan_tier as enum ('none','builder','founder','studio');
create type sub_status as enum ('trialing','active','past_due','canceled','incomplete');
create type idea_status as enum ('draft','waitlist','open','forming','active','launched','archived');
create type member_role as enum ('idea','member');
create type task_status as enum ('todo','done','moved');
create type waitlist_status as enum ('waiting','invited','claimed','expired');
create type fundi_kind as enum ('plan','follow_up','recap','slip','answer','nudge','intro');
create type notif_kind as enum ('join','spot_filled','task_due','task_late','checkin','fundi','wave_open','seal','system');

-- ───────────────────────── profiles (1:1 auth.users)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique,
  name text not null default '',
  avatar_url text,
  city text,
  bio text,
  skills skill[] not null default '{}' check (cardinality(skills) <= 2),
  hours hours_band,
  is_adult boolean not null default false,          -- 18+ confirmed at sign up
  onboarded_at timestamptz,
  plan plan_tier not null default 'none',            -- denormalised from subscriptions by webhook
  founding_number int unique,                        -- 1..100 for Founding 100
  created_at timestamptz not null default now()
);

-- ───────────────────────── billing
create table subscriptions (
  id text primary key,                               -- stripe subscription id
  user_id uuid not null references profiles on delete cascade,
  tier plan_tier not null,
  status sub_status not null,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  founding boolean not null default false,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── waitlist + referrals
create table waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  user_id uuid references profiles on delete set null,
  skills skill[] not null default '{}',
  hours hours_band,
  idea_text text,
  ref_code text not null unique default substr(md5(random()::text), 1, 8),
  referred_by text references waitlist(ref_code),
  boost int not null default 0,                      -- +10 per joined referral
  wave int,
  status waitlist_status not null default 'waiting',
  invited_at timestamptz,
  claim_expires_at timestamptz,
  created_at timestamptz not null default now()
);
-- Position = arrival order minus 10 per friend who joined with your link.
create view waitlist_positions as
  with base as (
    select id, email, user_id, boost, row_number() over (order by created_at) as arrival
    from waitlist where status = 'waiting'
  )
  select id, email, user_id, row_number() over (order by arrival - boost * 10, arrival) as place from base;

-- Public sign-up from the web. Called with the service role by /api/waitlist.
create or replace function waitlist_join(p_email text, p_skills skill[], p_hours hours_band, p_idea text, p_ref text)
returns table (place bigint, ref_code text, founding_left int, total bigint, founding boolean)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare v_id uuid; v_new boolean := false;
begin
  select id into v_id from waitlist where email = lower(p_email);
  if v_id is null then
    insert into waitlist (email, skills, hours, idea_text, referred_by)
    values (lower(p_email), coalesce(p_skills, '{}'), p_hours, nullif(trim(p_idea), ''),
            (select w.ref_code from waitlist w where w.ref_code = p_ref))
    returning id into v_id;
    v_new := true;
  end if;
  if v_new and p_ref is not null then
    update waitlist set boost = boost + 1 where waitlist.ref_code = p_ref and email <> lower(p_email);
  end if;
  return query
    select wp.place, w.ref_code,
           greatest(0, 100 - (select count(*) from waitlist))::int,
           (select count(*) from waitlist),
           coalesce(wp.place <= 100, false)  -- founding 100 = the first 100 of the line (referrals count)
    from waitlist w left join waitlist_positions wp on wp.id = w.id where w.id = v_id;
end $$;
revoke all on function waitlist_join from public, anon, authenticated;

-- ───────────────────────── seasons
create table seasons (
  id serial primary key,
  name text not null,                                -- "season i"
  starts_on date not null,
  demo_day date not null,
  weeks int not null default 8 check (weeks between 8 and 12),  -- build phase: 8 to 12 weeks
  opens_when_waitlist int not null default 100                   -- the first wave opens once the list hits this
);
-- demo day is set per season, typically between week 12 and 16 after kickoff.

-- ───────────────────────── ideas / projects (one row = one business)
create table ideas (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  owner_id uuid not null references profiles on delete cascade,
  season_id int references seasons,
  title text not null,
  pitch text not null,                               -- one line
  city text,
  remote_ok boolean not null default true,
  status idea_status not null default 'open',
  created_at timestamptz not null default now()
);
create table idea_spots (                            -- the roles the team is missing
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas on delete cascade,
  skill skill not null,
  filled_by uuid references profiles on delete set null,
  filled_at timestamptz
);
create table memberships (
  idea_id uuid not null references ideas on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  role member_role not null default 'member',
  skill skill,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (idea_id, user_id)
);
-- equity is always equal: computed, never stored
create view idea_equity as
  select idea_id, count(*) filter (where left_at is null) as owners,
         round(100.0 / nullif(count(*) filter (where left_at is null), 0), 1) as pct_each
  from memberships group by idea_id;

-- ───────────────────────── weeks, tasks, check-ins
create table tasks (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas on delete cascade,
  week int not null check (week between 1 and 8),
  title text not null,
  owner_id uuid references profiles on delete set null,
  hours numeric(4,1) not null default 1,
  due_on date,
  status task_status not null default 'todo',
  steps jsonb not null default '[]',                 -- [{title, done}]
  created_by_fundi boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create table checkins (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  week int not null,
  feeling text check (feeling in ('heavy','ok','good','great')),
  stuck text,
  voice_url text,
  created_at timestamptz not null default now(),
  unique (idea_id, user_id, week)
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas on delete cascade,
  user_id uuid references profiles on delete set null, -- null = fundi
  body text not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── fundi
create table fundi_events (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid references ideas on delete cascade,
  user_id uuid references profiles on delete cascade, -- target person, null = whole team
  kind fundi_kind not null,
  title text,
  body text not null,
  payload jsonb not null default '{}',               -- proposed changes, options, stats
  needs_action boolean not null default false,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────────────────────── inbox, seals, safety
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  kind notif_kind not null,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table seals (
  user_id uuid not null references profiles on delete cascade,
  code text not null,                                -- 'first_team','founding_100','demo_day',...
  idea_id uuid references ideas on delete set null,
  earned_at timestamptz not null default now(),
  primary key (user_id, code, idea_id)
);
create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles on delete cascade,
  target_user uuid references profiles on delete cascade,
  target_idea uuid references ideas on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);
create table blocks (
  user_id uuid not null references profiles on delete cascade,
  blocked_id uuid not null references profiles on delete cascade,
  primary key (user_id, blocked_id)
);

-- ───────────────────────── helpers
create or replace function is_member(p_idea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships
                 where idea_id = p_idea and user_id = auth.uid() and left_at is null)
$$;

create or replace function current_plan() returns plan_tier
language sql stable security definer set search_path = public as $$
  select coalesce((select plan from profiles where id = auth.uid()), 'none')
$$;

-- new auth user → profile row
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''), new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- join an idea: atomic, enforces plan + spot + active-project cap
create or replace function join_idea(p_idea uuid, p_skill skill) returns void
language plpgsql security definer set search_path = public as $$
declare v_plan plan_tier; v_active int; v_cap int; v_spot uuid;
begin
  select plan into v_plan from profiles where id = auth.uid();
  if v_plan = 'none' then raise exception 'plan_required'; end if;
  select count(*) into v_active from memberships m join ideas i on i.id = m.idea_id
    where m.user_id = auth.uid() and m.left_at is null and i.status in ('open','forming','active');
  v_cap := case v_plan when 'builder' then 3 when 'founder' then 10 else 1000 end;
  if v_active >= v_cap then raise exception 'project_cap'; end if;
  select id into v_spot from idea_spots
    where idea_id = p_idea and skill = p_skill and filled_by is null limit 1 for update skip locked;
  if v_spot is null then raise exception 'spot_taken'; end if;
  update idea_spots set filled_by = auth.uid(), filled_at = now() where id = v_spot;
  insert into memberships (idea_id, user_id, role, skill) values (p_idea, auth.uid(), 'member', p_skill)
    on conflict (idea_id, user_id) do update set left_at = null, skill = excluded.skill;
end $$;

-- ───────────────────────── RLS
alter table profiles enable row level security;
alter table subscriptions enable row level security;
alter table waitlist enable row level security;
alter table seasons enable row level security;
alter table ideas enable row level security;
alter table idea_spots enable row level security;
alter table memberships enable row level security;
alter table tasks enable row level security;
alter table checkins enable row level security;
alter table messages enable row level security;
alter table fundi_events enable row level security;
alter table notifications enable row level security;
alter table seals enable row level security;
alter table reports enable row level security;
alter table blocks enable row level security;

create policy "profiles readable by signed-in" on profiles for select to authenticated using (true);
create policy "own profile update" on profiles for update to authenticated using (id = auth.uid())
  with check (id = auth.uid());

create policy "own subscription" on subscriptions for select to authenticated using (user_id = auth.uid());
create policy "own waitlist row" on waitlist for select to authenticated using (user_id = auth.uid());

create policy "seasons public" on seasons for select using (true);

create policy "ideas readable" on ideas for select to authenticated using (status <> 'draft' or owner_id = auth.uid());
create policy "founders post ideas" on ideas for insert to authenticated
  with check (owner_id = auth.uid() and current_plan() in ('founder','studio'));
create policy "owner edits idea" on ideas for update to authenticated using (owner_id = auth.uid());

create policy "spots readable" on idea_spots for select to authenticated using (true);
create policy "owner manages spots" on idea_spots for all to authenticated
  using (exists (select 1 from ideas where id = idea_id and owner_id = auth.uid()));

create policy "memberships readable" on memberships for select to authenticated using (true);
create policy "leave yourself" on memberships for update to authenticated using (user_id = auth.uid());

create policy "team reads tasks" on tasks for select to authenticated using (is_member(idea_id));
create policy "team writes tasks" on tasks for all to authenticated using (is_member(idea_id))
  with check (is_member(idea_id));

create policy "team reads checkins" on checkins for select to authenticated using (is_member(idea_id));
create policy "own checkin" on checkins for insert to authenticated
  with check (user_id = auth.uid() and is_member(idea_id));

create policy "team reads chat" on messages for select to authenticated using (is_member(idea_id));
create policy "team posts chat" on messages for insert to authenticated
  with check (user_id = auth.uid() and is_member(idea_id));

create policy "team reads fundi" on fundi_events for select to authenticated
  using ((idea_id is not null and is_member(idea_id)) or user_id = auth.uid());
create policy "team resolves fundi" on fundi_events for update to authenticated
  using ((idea_id is not null and is_member(idea_id)) or user_id = auth.uid());

create policy "own notifications" on notifications for select to authenticated using (user_id = auth.uid());
create policy "mark read" on notifications for update to authenticated using (user_id = auth.uid());

create policy "seals public" on seals for select to authenticated using (true);
create policy "file report" on reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "own blocks" on blocks for all to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- realtime for the live bits
alter publication supabase_realtime add table messages, tasks, idea_spots, notifications, fundi_events;

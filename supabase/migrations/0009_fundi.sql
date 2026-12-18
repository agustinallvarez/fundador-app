-- Fundador AI · fundi module (the ai team lead)
-- 12-week roadmaps, onboarding interview, per-project fundi settings, ask limits,
-- and idempotent fundi events for the cron.

-- seasons build for 8 to 12 weeks; leave room for the demo-day weeks after the build
alter table tasks drop constraint if exists tasks_week_check;
alter table tasks add constraint tasks_week_check check (week between 1 and 16);

-- the cron must never say the same thing twice
alter table fundi_events add column if not exists dedupe_key text;
create unique index if not exists fundi_events_dedupe on fundi_events (dedupe_key) where dedupe_key is not null;
create index if not exists fundi_events_idea on fundi_events (idea_id, created_at desc);

-- ───────────────────────── 12-week plan (milestones), drafted by fundi, approved by the leader
create table idea_roadmaps (
  idea_id uuid primary key references ideas on delete cascade,
  weeks int not null default 12 check (weeks between 4 and 12),
  milestones jsonb not null default '[]',            -- [{week, title, outcome, owners[]}]
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── onboarding interview (one per idea)
create table fundi_interviews (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null unique references ideas on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  turns jsonb not null default '[]',                 -- [{role: fundi|you, text}]
  done_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────────────────────── per-project settings (Figma 18.05)
create table idea_fundi_settings (
  idea_id uuid primary key references ideas on delete cascade,
  monday_plan boolean not null default true,
  friday_recap boolean not null default true,
  checkins_in_chat boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── asks, for the basic plan's weekly limit
create table fundi_asks (
  id bigserial primary key,
  user_id uuid not null references profiles on delete cascade,
  idea_id uuid references ideas on delete cascade,
  created_at timestamptz not null default now()
);
create index fundi_asks_user on fundi_asks (user_id, created_at desc);

alter table idea_roadmaps enable row level security;
alter table fundi_interviews enable row level security;
alter table idea_fundi_settings enable row level security;
alter table fundi_asks enable row level security;

create policy "team reads roadmap" on idea_roadmaps for select to authenticated using (is_member(idea_id));
create policy "leader writes roadmap" on idea_roadmaps for all to authenticated
  using (exists (select 1 from ideas where id = idea_id and owner_id = auth.uid()))
  with check (exists (select 1 from ideas where id = idea_id and owner_id = auth.uid()));

create policy "own interview" on fundi_interviews for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "team reads fundi settings" on idea_fundi_settings for select to authenticated using (is_member(idea_id));
create policy "leader writes fundi settings" on idea_fundi_settings for all to authenticated
  using (exists (select 1 from ideas where id = idea_id and owner_id = auth.uid()))
  with check (exists (select 1 from ideas where id = idea_id and owner_id = auth.uid()));

create policy "own asks" on fundi_asks for select to authenticated using (user_id = auth.uid());
create policy "log own ask" on fundi_asks for insert to authenticated with check (user_id = auth.uid());

-- fundi writes events, tasks and chat lines through the service role (after the app
-- checked membership), so no extra insert policies are needed for those tables.

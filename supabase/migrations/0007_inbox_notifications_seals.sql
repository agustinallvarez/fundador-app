-- Fundador AI · module 4: inbox, notifications, realtime, seals + badges, account recovery.
-- Fan-out happens in the database so every writer (app, fundi, cron) produces the same inbox.
-- Delivery (push + email) happens in /api/notify/deliver, called by a Database Webhook on
-- `notifications` INSERT (see README · notifications).

-- ───────────────────────── kinds
alter type notif_kind add value if not exists 'mention';
alter type notif_kind add value if not exists 'member_left';
alter type notif_kind add value if not exists 'badge';
alter type notif_kind add value if not exists 'demo_day';
alter type notif_kind add value if not exists 'new_idea';

-- ───────────────────────── notifications: who caused it, which idea, delivery bookkeeping
alter table notifications
  add column if not exists actor_id uuid references profiles on delete set null,
  add column if not exists idea_id uuid references ideas on delete cascade,
  add column if not exists fundi_kind fundi_kind,
  add column if not exists pushed_at timestamptz,
  add column if not exists emailed_at timestamptz;
create index if not exists notifications_user_created on notifications (user_id, created_at desc);

-- ───────────────────────── profiles: returning-user + age
alter table profiles
  add column if not exists last_seen_at timestamptz,
  add column if not exists email text;               -- copy for digests; kept in sync below

-- ───────────────────────── notification preferences (Figma 17.04)
-- Fundi follow-ups can be snoozed, never muted, so they have no column.
create table if not exists notification_prefs (
  user_id uuid primary key references profiles on delete cascade,
  monday_plan boolean not null default true,
  joins boolean not null default true,              -- someone joined or left your projects
  slipped boolean not null default true,            -- only tasks that block others
  friday_recap boolean not null default true,
  demo_day boolean not null default true,           -- 1 week, 1 day, 1 hour
  new_ideas boolean not null default false,         -- max 1 a week
  quiet_on boolean not null default true,
  quiet_from time not null default '22:00',
  quiet_to time not null default '08:00',
  tz text not null default 'Europe/Lisbon',
  email_digest text not null default 'weekly' check (email_digest in ('off','daily','weekly')),
  last_digest_at timestamptz,
  push_asked_at timestamptz,                        -- we only ask once a reason exists
  updated_at timestamptz not null default now()
);

create table if not exists push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references profiles on delete cascade,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── seals: serial numbers + "seen" for the unlock moment
alter table seals drop constraint if exists seals_pkey;
alter table seals alter column idea_id drop not null;   -- founding 100 has no idea
alter table seals
  add column if not exists id uuid not null default gen_random_uuid(),
  add column if not exists serial text,
  add column if not exists seen_at timestamptz;
alter table seals add primary key (id);
create unique index if not exists seals_unique on seals (user_id, code, coalesce(idea_id, '00000000-0000-0000-0000-000000000000'::uuid));
create sequence if not exists seal_serial_seq;

-- ───────────────────────── badges: milestone levels (Figma 17.05 "three for three")
create table if not exists badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  code text not null,                               -- 'projects_done','weeks_on_time','checkins'
  level int not null,
  earned_at timestamptz not null default now(),
  seen_at timestamptz,
  unique (user_id, code, level)
);

-- motivational nudges (Figma 17.06): written by fundi / cron, shown max 1 a day on open
create table if not exists nudges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  idea_id uuid references ideas on delete cascade,
  title text not null,
  body text,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);

-- ───────────────────────── account recovery (Figma 12.03). A person answers within a day.
create table if not exists recovery_requests (
  id uuid primary key default gen_random_uuid(),
  reason text not null check (reason in ('no_code','lost_email','compromised')),
  old_email text,
  new_email text not null,
  project text,
  status text not null default 'open' check (status in ('open','done','rejected')),
  ip text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── RLS
alter table notification_prefs enable row level security;
alter table push_subscriptions enable row level security;
alter table badges enable row level security;
alter table nudges enable row level security;
alter table recovery_requests enable row level security; -- service role only

create policy "own prefs" on notification_prefs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own push subs" on push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "badges public" on badges for select to authenticated using (true);
create policy "own badge seen" on badges for update to authenticated using (user_id = auth.uid());
create policy "own seal seen" on seals for update to authenticated using (user_id = auth.uid());
create policy "own nudges" on nudges for select to authenticated using (user_id = auth.uid());
create policy "own nudge seen" on nudges for update to authenticated using (user_id = auth.uid());
-- people may only flip "seen" / "read", never serials, levels or titles
revoke update on seals, badges, nudges, notifications from authenticated;
grant update (seen_at) on seals, badges, nudges to authenticated;
grant update (read_at) on notifications to authenticated;

-- ───────────────────────── helpers
create or replace function notify_user(p_user uuid, p_kind notif_kind, p_title text, p_body text,
  p_href text, p_actor uuid default null, p_idea uuid default null, p_fundi fundi_kind default null)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, kind, title, body, href, actor_id, idea_id, fundi_kind)
  select p_user, p_kind, p_title, p_body, p_href, p_actor, p_idea, p_fundi
  where p_user is not null
    and not exists (select 1 from blocks where user_id = p_user and blocked_id = p_actor);
$$;

-- award a seal once; other modules call this (logo, landing, customer, demo_day…)
create or replace function award_seal(p_user uuid, p_code text, p_idea uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_prefix text := 'fnd-' || left(replace(p_code, '_', ''), 2) || '-';
begin
  insert into seals (user_id, code, idea_id, serial)
  values (p_user, p_code, p_idea, v_prefix || lpad(nextval('seal_serial_seq')::text, 4, '0'))
  on conflict do nothing;
end $$;
revoke execute on function award_seal(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function notify_user(uuid, notif_kind, text, text, text, uuid, uuid, fundi_kind) from public, anon, authenticated;

-- ───────────────────────── fan-out triggers
-- someone joins: tell the team, award first team, full team when every spot is filled
create or replace function on_membership_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_idea record; v_name text; v_open int; m record;
begin
  select id, slug, title into v_idea from ideas where id = new.idea_id;
  select name into v_name from profiles where id = new.user_id;

  if tg_op = 'INSERT' and new.role = 'member' or (tg_op = 'UPDATE' and old.left_at is not null and new.left_at is null) then
    for m in select user_id from memberships where idea_id = new.idea_id and left_at is null and user_id <> new.user_id loop
      perform notify_user(m.user_id, 'join', v_name || ' joined ' || v_idea.title || coalesce(' as ' || new.skill::text, ''),
        'say hi', '/inbox/joined/' || v_idea.slug || '/' || new.user_id, new.user_id, new.idea_id);
    end loop;
    if not exists (select 1 from seals where user_id = new.user_id and code = 'first_team') then
      perform award_seal(new.user_id, 'first_team', new.idea_id);
    end if;
    select count(*) into v_open from idea_spots where idea_id = new.idea_id and filled_by is null;
    if v_open = 0 then
      for m in select user_id from memberships where idea_id = new.idea_id and left_at is null loop
        perform award_seal(m.user_id, 'full_team', new.idea_id);
      end loop;
    end if;
  elsif tg_op = 'UPDATE' and old.left_at is null and new.left_at is not null then
    for m in select user_id from memberships where idea_id = new.idea_id and left_at is null loop
      perform notify_user(m.user_id, 'member_left', v_name || ' left ' || v_idea.title,
        'fundi is rebalancing the week', '/projects/' || v_idea.slug, new.user_id, new.idea_id);
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists membership_fanout on memberships;
create trigger membership_fanout after insert or update on memberships
  for each row execute function on_membership_change();

-- first idea posted
create or replace function on_idea_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from seals where user_id = new.owner_id and code = 'idea') then
    perform award_seal(new.owner_id, 'idea', new.id);
  end if;
  return new;
end $$;
drop trigger if exists idea_seal on ideas;
create trigger idea_seal after insert on ideas for each row execute function on_idea_insert();

-- idea launched → projects_done badge levels 1, 3, 5, 10, 25
create or replace function on_idea_launched() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record; v_done int;
begin
  if new.status = 'launched' and old.status <> 'launched' then
    for m in select user_id from memberships where idea_id = new.id and left_at is null loop
      select count(*) into v_done from memberships ms join ideas i on i.id = ms.idea_id
        where ms.user_id = m.user_id and ms.left_at is null and i.status = 'launched';
      if v_done in (1, 3, 5, 10, 25) then
        insert into badges (user_id, code, level) values (m.user_id, 'projects_done', v_done) on conflict do nothing;
      end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists idea_launched_badge on ideas;
create trigger idea_launched_badge after update of status on ideas for each row execute function on_idea_launched();

-- founding number assigned → founding 100 seal
create or replace function on_founding() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.founding_number is not null and old.founding_number is null then
    insert into seals (user_id, code, serial) values (new.id, 'founding_100', 'fnd-100-' || lpad(new.founding_number::text, 3, '0'))
    on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists founding_seal on profiles;
create trigger founding_seal after update of founding_number on profiles for each row execute function on_founding();

-- 3 check-ins in a row → seal
create or replace function on_checkin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from checkins where idea_id = new.idea_id and user_id = new.user_id
        and week between new.week - 2 and new.week) = 3 then
    perform award_seal(new.user_id, 'checkins', new.idea_id);
  end if;
  return new;
end $$;
drop trigger if exists checkin_seal on checkins;
create trigger checkin_seal after insert on checkins for each row execute function on_checkin();

-- seal or badge earned → inbox line (the pop-up itself reads seen_at)
create or replace function on_seal() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_title text;
begin
  select title into v_title from ideas where id = new.idea_id;
  perform notify_user(new.user_id, 'seal', 'seal earned · ' || replace(new.code, '_', ' '),
    coalesce(v_title, null), '/profile/seals/' || new.code, null, new.idea_id);
  return new;
end $$;
drop trigger if exists seal_notify on seals;
create trigger seal_notify after insert on seals for each row execute function on_seal();

create or replace function on_badge() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform notify_user(new.user_id, 'badge', 'badge · ' || new.level || ' ' || replace(new.code, '_', ' '), null, '/profile/seals', null, null);
  return new;
end $$;
drop trigger if exists badge_notify on badges;
create trigger badge_notify after insert on badges for each row execute function on_badge();

-- chat: @handle mentions only (every message would be noise)
create or replace function on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_idea record; v_name text; m record;
begin
  if new.user_id is null or position('@' in new.body) = 0 then return new; end if;
  select slug, title into v_idea from ideas where id = new.idea_id;
  select name into v_name from profiles where id = new.user_id;
  for m in
    select p.id from memberships ms join profiles p on p.id = ms.user_id
    where ms.idea_id = new.idea_id and ms.left_at is null and p.id <> new.user_id and p.handle is not null
      and new.body ~* ('@' || p.handle || '\M')
  loop
    perform notify_user(m.id, 'mention', v_name || ' mentioned you', '“' || left(new.body, 80) || '”',
      '/projects/' || v_idea.slug || '/chat', new.user_id, new.idea_id);
  end loop;
  return new;
end $$;
drop trigger if exists message_mentions on messages;
create trigger message_mentions after insert on messages for each row execute function on_message();

-- fundi events → inbox (plans, slips, recaps; follow-ups go to the person they're about)
create or replace function on_fundi_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_idea record; m record;
begin
  if new.kind in ('answer', 'intro') then return new; end if;
  select slug, title into v_idea from ideas where id = new.idea_id;
  for m in
    select new.user_id as uid where new.user_id is not null
    union
    select user_id from memberships where new.user_id is null and idea_id = new.idea_id and left_at is null
  loop
    perform notify_user(m.uid, 'fundi', coalesce(new.title, 'fundi'),
      coalesce(v_idea.title || ' · ', '') || left(new.body, 90), '/fundi?team=' || coalesce(v_idea.slug, ''), null, new.idea_id, new.kind);
  end loop;
  return new;
end $$;
drop trigger if exists fundi_notify on fundi_events;
create trigger fundi_notify after insert on fundi_events for each row execute function on_fundi_event();

-- keep profiles.email in sync for digests
create or replace function sync_profile_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update profiles set email = new.email where id = new.id;
  return new;
end $$;
-- name sorts after on_auth_user_created so the profile row exists on sign-up
drop trigger if exists on_auth_zz_email on auth.users;
create trigger on_auth_zz_email after insert or update of email on auth.users
  for each row execute function sync_profile_email();

-- realtime for the new live bits
alter publication supabase_realtime add table seals, badges;

-- Fundador AI · team meetings
-- Someone proposes a day and a few times, every member ticks what works, the slot everyone can make
-- is picked on its own (or the organizer picks), and it goes to everyone's calendar with a call link.
-- Call links / calendar events are made by the app server (src/lib/meetings/sync.ts) with the
-- organizer's connected google / microsoft / zoom account; tokens live in calendar_connections,
-- which only service_role can read.

create table meetings (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references ideas on delete cascade,
  created_by uuid not null references profiles on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  note text check (char_length(note) <= 500),
  duration_min int not null default 30 check (duration_min between 10 and 240),
  provider text not null default 'jitsi' check (provider in ('google_meet','teams','zoom','jitsi','link')),
  join_url text check (join_url is null or join_url ~ '^https://'),
  status text not null default 'polling' check (status in ('polling','confirmed','canceled')),
  starts_at timestamptz,
  tz text not null default 'UTC',
  calendar_synced text check (calendar_synced in ('google','microsoft')),
  external jsonb not null default '{}'::jsonb,   -- event / meeting ids in google, outlook, zoom
  created_at timestamptz not null default now()
);
create index meetings_idea on meetings (idea_id, status, starts_at);

create table meeting_options (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references meetings on delete cascade,
  starts_at timestamptz not null,
  unique (meeting_id, starts_at)
);

create table meeting_answers (
  meeting_id uuid not null references meetings on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  option_ids uuid[] not null default '{}',     -- empty = none of these work
  answered_at timestamptz not null default now(),
  primary key (meeting_id, user_id)
);

-- oauth tokens: never readable by the api roles, only by the server (service_role)
create table calendar_connections (
  user_id uuid not null references profiles on delete cascade,
  account text not null check (account in ('google','microsoft','zoom')),
  email text,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, account)
);

-- secret address of each person's meetings feed (subscribe once in any calendar app)
create table calendar_feeds (
  user_id uuid primary key references profiles on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

alter table meetings enable row level security;
alter table meeting_options enable row level security;
alter table meeting_answers enable row level security;
alter table calendar_connections enable row level security;
alter table calendar_feeds enable row level security;

create policy "meetings: my teams" on meetings for select to authenticated using (is_member(idea_id));
create policy "meeting options: my teams" on meeting_options for select to authenticated
  using (exists (select 1 from meetings m where m.id = meeting_id and is_member(m.idea_id)));
create policy "meeting answers: my teams" on meeting_answers for select to authenticated
  using (exists (select 1 from meetings m where m.id = meeting_id and is_member(m.idea_id)));
create policy "calendar feed: mine" on calendar_feeds for select to authenticated using (user_id = auth.uid());

-- ───────── helpers
create or replace function meeting_when(p_at timestamptz, p_tz text) returns text
language sql immutable as $$
  select lower(to_char(p_at at time zone coalesce(nullif(p_tz, ''), 'UTC'), 'Dy DD Mon, HH24:MI')) || ' ' ||
         lower(coalesce(nullif(split_part(p_tz, '/', 2), ''), p_tz, 'utc')) || ' time'
$$;

create or replace function meeting_href(p_meeting uuid) returns text
language sql stable security definer set search_path = public as $$
  select '/projects/' || i.slug || '/meetings/' || m.id from meetings m join ideas i on i.id = m.idea_id where m.id = p_meeting
$$;

-- set the slot, tell the team, and have fundi drop it in the team chat
create or replace function meeting_confirm_internal(p_meeting uuid, p_option uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v meetings; v_at timestamptz; r record;
begin
  select starts_at into v_at from meeting_options where id = p_option and meeting_id = p_meeting;
  if v_at is null then raise exception 'no_option'; end if;
  update meetings set status = 'confirmed', starts_at = v_at where id = p_meeting and status = 'polling' returning * into v;
  if v is null then raise exception 'not_polling'; end if;
  for r in select user_id from memberships where idea_id = v.idea_id and left_at is null loop
    perform notify_user(r.user_id, 'system', v.title || ' is set', meeting_when(v_at, v.tz), meeting_href(v.id), v.created_by, v.idea_id);
  end loop;
  insert into messages (idea_id, user_id, body)
  values (v.idea_id, null, v.title || ' is set for ' || meeting_when(v_at, v.tz) || '. it''s in meetings, with the call link and add-to-calendar.');
end $$;

-- ───────── propose: 1..8 future times. one time = set right away
create or replace function create_meeting(p_idea uuid, p_title text, p_note text, p_duration int, p_provider text,
  p_link text, p_options timestamptz[], p_tz text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_opt uuid; v_all uuid[]; r record;
begin
  if not is_member(p_idea) then raise exception 'not_member'; end if;
  if coalesce(array_length(p_options, 1), 0) not between 1 and 8 then raise exception 'options'; end if;
  if exists (select 1 from unnest(p_options) t where t < now()) then raise exception 'past'; end if;
  insert into meetings (idea_id, created_by, title, note, duration_min, provider, join_url, tz)
    values (p_idea, auth.uid(), p_title, nullif(p_note, ''), p_duration, p_provider,
            case when p_provider = 'link' then p_link end, coalesce(nullif(p_tz, ''), 'UTC'))
    returning id into v_id;
  insert into meeting_options (meeting_id, starts_at) select distinct v_id, t from unnest(p_options) t;
  select array_agg(id order by starts_at) into v_all from meeting_options where meeting_id = v_id;
  insert into meeting_answers (meeting_id, user_id, option_ids) values (v_id, auth.uid(), v_all);
  if array_length(v_all, 1) = 1 then
    perform meeting_confirm_internal(v_id, v_all[1]);
  else
    for r in select user_id from memberships where idea_id = p_idea and left_at is null and user_id <> auth.uid() loop
      perform notify_user(r.user_id, 'system', 'pick your times · ' || p_title,
        array_length(v_all, 1) || ' options. the time everyone can make is set on its own.', meeting_href(v_id), auth.uid(), p_idea);
    end loop;
  end if;
  return v_id;
end $$;

-- ───────── answer. when everyone has answered, the earliest time that works for all is set
create or replace function answer_meeting(p_meeting uuid, p_options uuid[]) returns text
language plpgsql security definer set search_path = public as $$
declare v meetings; v_pick uuid; v_members int; v_answered int;
begin
  select * into v from meetings where id = p_meeting;
  if v is null or not is_member(v.idea_id) then raise exception 'not_member'; end if;
  if v.status <> 'polling' then return v.status; end if;
  insert into meeting_answers (meeting_id, user_id, option_ids)
    values (p_meeting, auth.uid(), coalesce((select array_agg(id) from meeting_options where meeting_id = p_meeting and id = any(p_options)), '{}'))
    on conflict (meeting_id, user_id) do update set option_ids = excluded.option_ids, answered_at = now();

  select count(*) into v_members from memberships where idea_id = v.idea_id and left_at is null;
  select count(*) into v_answered from meeting_answers a join memberships ms on ms.idea_id = v.idea_id and ms.user_id = a.user_id and ms.left_at is null
    where a.meeting_id = p_meeting;
  if v_answered < v_members then return 'polling'; end if;

  select o.id into v_pick from meeting_options o
  where o.meeting_id = p_meeting and o.starts_at > now()
    and (select count(*) from meeting_answers a join memberships ms on ms.idea_id = v.idea_id and ms.user_id = a.user_id and ms.left_at is null
         where a.meeting_id = p_meeting and o.id = any(a.option_ids)) = v_members
  order by o.starts_at limit 1;
  if v_pick is null then
    perform notify_user(v.created_by, 'system', 'no time works for everyone · ' || v.title,
      'everyone answered. pick the best one or propose new times.', meeting_href(v.id), null, v.idea_id);
    return 'polling';
  end if;
  perform meeting_confirm_internal(p_meeting, v_pick);
  return 'confirmed';
end $$;

-- ───────── the organizer (or the leader) can set any of the times
create or replace function confirm_meeting(p_meeting uuid, p_option uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v meetings;
begin
  select * into v from meetings where id = p_meeting;
  if v is null or not (v.created_by = auth.uid() or exists (select 1 from ideas where id = v.idea_id and owner_id = auth.uid())) then
    raise exception 'not_organizer';
  end if;
  perform meeting_confirm_internal(p_meeting, p_option);
end $$;

create or replace function cancel_meeting(p_meeting uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v meetings; r record;
begin
  select * into v from meetings where id = p_meeting;
  if v is null or not (v.created_by = auth.uid() or exists (select 1 from ideas where id = v.idea_id and owner_id = auth.uid())) then
    raise exception 'not_organizer';
  end if;
  update meetings set status = 'canceled' where id = p_meeting;
  for r in select user_id from memberships where idea_id = v.idea_id and left_at is null and user_id <> auth.uid() loop
    perform notify_user(r.user_id, 'system', v.title || ' was canceled',
      case when v.starts_at is not null then meeting_when(v.starts_at, v.tz) end, meeting_href(v.id), auth.uid(), v.idea_id);
  end loop;
end $$;

-- which accounts I connected (labels only, never the tokens)
create or replace function my_calendar_connections() returns table (account text, email text)
language sql stable security definer set search_path = public as $$
  select account, email from calendar_connections where user_id = auth.uid()
$$;

create or replace function disconnect_calendar(p_account text) returns void
language sql security definer set search_path = public as $$
  delete from calendar_connections where user_id = auth.uid() and account = p_account
$$;

create or replace function my_calendar_feed() returns text
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  insert into calendar_feeds (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select token into v from calendar_feeds where user_id = auth.uid();
  return v;
end $$;

-- ───────── api grants (same rule as 0004 / 0009)
grant all on meetings, meeting_options, meeting_answers, calendar_connections, calendar_feeds to service_role;
grant select on meetings, meeting_options, meeting_answers, calendar_feeds to authenticated;
revoke all on calendar_connections from authenticated, anon;
revoke execute on function meeting_confirm_internal(uuid, uuid) from public, anon, authenticated;
grant execute on function
  create_meeting(uuid, text, text, int, text, text, timestamptz[], text),
  answer_meeting(uuid, uuid[]),
  confirm_meeting(uuid, uuid),
  cancel_meeting(uuid),
  my_calendar_connections(),
  disconnect_calendar(text),
  my_calendar_feed(),
  meeting_when(timestamptz, text)
to authenticated;
grant execute on function meeting_confirm_internal(uuid, uuid), meeting_href(uuid) to service_role;

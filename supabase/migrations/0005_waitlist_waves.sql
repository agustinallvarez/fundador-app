-- Waitlist waves + 48 h claim (Figma 21: invite when your wave opens, 48 h to claim,
-- founding 100 activation, missed wave). Rules from Agustin 2026-12-18:
-- the app opens when the list reaches 100; then waves of 20–30 people a week;
-- the first 100 of the line are the Founding 100 (referrals count).

alter table waitlist
  add column if not exists idea_skills skill[] not null default '{}',   -- skills the waitlist idea needs
  add column if not exists founding boolean not null default false,     -- frozen at invite time
  add column if not exists founding_number int,                         -- 1..100, frozen at invite time
  add column if not exists claim_token text unique;

-- Sign-up now also stores the skills the idea needs, and returns how many friends joined.
drop function if exists waitlist_join(text, skill[], hours_band, text, text);
create or replace function waitlist_join(p_email text, p_skills skill[], p_hours hours_band, p_idea text, p_ref text, p_idea_skills skill[] default '{}')
returns table (place bigint, ref_code text, founding_left int, total bigint, founding boolean, invited int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare v_id uuid; v_new boolean := false;
begin
  select id into v_id from waitlist where email = lower(p_email);
  if v_id is null then
    insert into waitlist (email, skills, hours, idea_text, idea_skills, referred_by)
    values (lower(p_email), coalesce(p_skills, '{}'), p_hours, nullif(trim(p_idea), ''), coalesce(p_idea_skills, '{}'),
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
           coalesce(wp.place <= 100, w.founding),
           w.boost
    from waitlist w left join waitlist_positions wp on wp.id = w.id where w.id = v_id;
end $$;
revoke all on function waitlist_join(text, skill[], hours_band, text, text, skill[]) from public, anon, authenticated;

-- Open the next wave: the top p_size of the line get a claim link valid 48 h.
-- Refuses until the list has reached the season's opening size, unless p_force.
-- Founding numbers 1..100 are handed out in line order across waves.
create or replace function waitlist_open_wave(p_size int default 25, p_force boolean default false)
returns table (email text, claim_token text, wave int, founding boolean, founding_number int, claim_expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare v_wave int; v_open int; v_total int; v_next_founding int;
begin
  select coalesce(max(s.opens_when_waitlist), 100) into v_open from seasons s;
  select count(*) into v_total from waitlist;
  if v_total < v_open and not p_force then
    raise exception 'waitlist has % of % needed to open', v_total, v_open;
  end if;
  select coalesce(max(w.wave), 0) + 1 into v_wave from waitlist w;
  select coalesce(max(w.founding_number), 0) into v_next_founding from waitlist w;

  return query
  with picked as (
    select wp.id, row_number() over (order by wp.place) as n
    from waitlist_positions wp
    order by wp.place
    limit greatest(1, least(p_size, 200))
  ), upd as (
    update waitlist w set
      status = 'invited',
      wave = v_wave,
      invited_at = now(),
      claim_expires_at = now() + interval '48 hours',
      claim_token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      founding = (v_next_founding + p.n) <= 100,
      founding_number = case when (v_next_founding + p.n) <= 100 then (v_next_founding + p.n)::int end
    from picked p where w.id = p.id
    returning w.email, w.claim_token, w.wave, w.founding, w.founding_number, w.claim_expires_at
  )
  select * from upd;
end $$;
revoke all on function waitlist_open_wave(int, boolean) from public, anon, authenticated;

-- Hourly: invites past 48 h become 'expired' (the "missed wave" screen offers the next one).
-- Founding numbers of expired invites are released so the next wave can take them.
create or replace function waitlist_expire_invites()
returns int language sql security definer set search_path = public as $$
  with x as (
    update waitlist set status = 'expired', founding = false, founding_number = null
    where status = 'invited' and claim_expires_at < now()
    returning 1
  ) select count(*)::int from x;
$$;
revoke all on function waitlist_expire_invites() from public, anon, authenticated;

-- Missed your wave: back in line for the next one. Arrival order is kept, so you're near the front.
create or replace function waitlist_requeue(p_token text)
returns boolean language sql security definer set search_path = public as $$
  with x as (
    update waitlist set status = 'waiting', claim_token = null, claim_expires_at = null
    where claim_token = p_token and status = 'expired'
    returning 1
  ) select exists(select 1 from x);
$$;
revoke all on function waitlist_requeue(text) from public, anon, authenticated;

-- Claim: links the invite to the signed-in profile and activates founding.
create or replace function waitlist_claim(p_token text, p_user uuid)
returns table (status waitlist_status, founding boolean, founding_number int)
language plpgsql security definer set search_path = public as $$
declare w waitlist%rowtype;
begin
  select * into w from waitlist where claim_token = p_token for update;
  if not found then return; end if;
  if w.status = 'invited' and w.claim_expires_at < now() then
    update waitlist set status = 'expired', founding = false, founding_number = null where id = w.id;
    return query select 'expired'::waitlist_status, false, null::int;
    return;
  end if;
  if w.status = 'invited' then
    update waitlist set status = 'claimed', user_id = p_user where id = w.id;
    if w.founding then
      update profiles set founding_number = w.founding_number where id = p_user and founding_number is null;
    end if;
    return query select 'claimed'::waitlist_status, w.founding, w.founding_number;
    return;
  end if;
  return query select w.status, w.founding, w.founding_number;
end $$;
revoke all on function waitlist_claim(text, uuid) from public, anon, authenticated;

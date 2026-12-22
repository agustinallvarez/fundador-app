-- Fundador AI · the idea owner is a member of their own team.
-- memberships has no insert policy (joins go through join_idea()), so the app's own insert
-- after posting an idea was silently refused. Do it in the database instead, and give new
-- ideas the latest season when one exists.

create or replace function idea_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.season_id is null then
    select id into new.season_id from seasons order by starts_on desc limit 1;
  end if;
  return new;
end $$;
drop trigger if exists idea_defaults on ideas;
create trigger idea_defaults before insert on ideas for each row execute function idea_defaults();

create or replace function idea_owner_membership() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into memberships (idea_id, user_id, role) values (new.id, new.owner_id, 'idea')
  on conflict (idea_id, user_id) do nothing;
  return new;
end $$;
drop trigger if exists idea_owner_membership on ideas;
create trigger idea_owner_membership after insert on ideas for each row execute function idea_owner_membership();

-- backfill ideas posted before this migration
insert into memberships (idea_id, user_id, role)
select i.id, i.owner_id, 'idea' from ideas i
where not exists (select 1 from memberships m where m.idea_id = i.id and m.user_id = i.owner_id);

-- fundi_events: upsert(..., onConflict: "dedupe_key") needs a plain unique index; a partial
-- one (where dedupe_key is not null) is not accepted by ON CONFLICT, so every fundi event
-- insert failed. NULLs stay distinct, so rows without a key are unaffected.
drop index if exists fundi_events_dedupe;
create unique index if not exists fundi_events_dedupe_key on fundi_events (dedupe_key);

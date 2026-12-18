-- Device tokens for native push (Capacitor iOS/Android shell).
create table push_tokens (
  token text primary key,
  user_id uuid not null references profiles on delete cascade,
  platform text not null check (platform in ('ios','android')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index push_tokens_user on push_tokens (user_id);
alter table push_tokens enable row level security;
create policy "own tokens" on push_tokens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

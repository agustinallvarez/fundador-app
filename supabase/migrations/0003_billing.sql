-- Payments module: Stripe state, 3-day grace, Founding 100 phases, trial once.
-- Stripe is the source of truth; the webhook mirrors it here and keeps profiles.plan
-- (the column every RLS check reads) equal to the *effective* tier.

alter table subscriptions
  add column if not exists price_id text,
  add column if not exists cancel_at timestamptz,          -- set when the member cancels at period end
  add column if not exists grace_until timestamptz,        -- first failed charge + 3 days
  add column if not exists updated_at timestamptz not null default now();
create index if not exists subscriptions_user_idx on subscriptions (user_id);

alter table profiles
  add column if not exists stripe_customer_id text unique,
  add column if not exists trial_used boolean not null default false;

-- Members could update their own row, plan and founding_number included.
-- Billing columns are now written only by the service role (webhook, waitlist).
revoke update on profiles from authenticated;
grant update (handle, name, avatar_url, city, bio, skills, hours, is_adult, onboarded_at) on profiles to authenticated;

-- Grace sweep: run daily (see /api/billing/grace). Anyone past_due whose 3 days are
-- over loses access until the card is fixed; Stripe keeps retrying meanwhile.
create or replace function billing_expire_grace() returns int
language sql security definer set search_path = public as $$
  with expired as (
    update profiles p set plan = 'none'
    from subscriptions s
    where s.user_id = p.id and s.status = 'past_due' and s.grace_until < now() and p.plan <> 'none'
    returning p.id
  )
  select count(*)::int from expired;
$$;
revoke all on function billing_expire_grace from public, anon, authenticated;

-- Webhook idempotency: Stripe retries deliveries, we handle each event once.
create table if not exists stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);
alter table stripe_events enable row level security; -- service role only

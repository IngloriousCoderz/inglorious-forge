-- The refresh tokens of Sign in with Apple, one per Apple client (the web's
-- Services ID, the iOS app's bundle ID). Only the Edge Functions read them:
-- erase-account revokes them before deleting the account.
create table public.apple_tokens (
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id text not null,
  refresh_token text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, client_id)
);

alter table public.apple_tokens enable row level security;

revoke all on public.apple_tokens from anon, authenticated;

-- One person, many devices: every browser that signs in to a profile gets its
-- token registered here (hash only), so it may edit that profile and its lists.
create table public.profile_tokens (
  token_hash text not null,
  profile_id text not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (token_hash, profile_id)
);
create index profile_tokens_profile on public.profile_tokens (profile_id);

alter table public.profile_tokens enable row level security;
revoke all on public.profile_tokens from anon, authenticated;
grant select, insert, update, delete on public.profile_tokens to service_role;

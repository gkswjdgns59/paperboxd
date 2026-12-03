-- Profile passwords. Chosen when a profile is first made; needed to sign in to
-- it from any other browser. Only a salted PBKDF2 hash is stored, in its own
-- table that the public API can never read.
create table public.profile_passwords (
  profile_id text primary key references public.profiles (id) on delete cascade,
  hash text not null,
  salt text not null,
  iterations integer not null check (iterations >= 100000),
  updated_at timestamptz not null default now()
);

-- Wrong-password attempts, to slow down guessing (see save-profile).
create table public.sign_in_failures (
  id bigint generated always as identity primary key,
  profile_id text not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now()
);
create index sign_in_failures_recent on public.sign_in_failures (profile_id, at);

alter table public.profile_passwords enable row level security;
alter table public.sign_in_failures enable row level security;
revoke all on public.profile_passwords from anon, authenticated;
revoke all on public.sign_in_failures from anon, authenticated;
grant select, insert, update, delete on public.profile_passwords to service_role;
grant select, insert, update, delete on public.sign_in_failures to service_role;

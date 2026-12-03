-- Public profiles. Like lists, there is no account system: a profile is owned
-- by the browser that holds its edit token (we store only the SHA-256 hash).
-- Writes go only through the `save-profile` Edge Function (service role).
create table public.profiles (
  id text primary key,
  token_hash text not null,
  name text not null check (char_length(name) between 1 and 60),
  name_key text not null,
  affiliation text check (char_length(affiliation) <= 120),
  -- The CHI programme person this profile claims to be (picked at sign-in), e.g. "chi26-214331".
  author_pid text check (author_pid ~ '^chi\d{2}-\d+$'),
  linkedin text check (linkedin ~ '^https://www\.linkedin\.com/in/[A-Za-z0-9_%-]{2,100}/?$'),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_owner on public.profiles (token_hash, name_key);
create index profiles_author on public.profiles (author_pid) where author_pid is not null;
create index profiles_name on public.profiles (name_key);

alter table public.profiles enable row level security;
create policy "Profiles are readable" on public.profiles for select to anon, authenticated using (true);

revoke all on public.profiles from anon, authenticated;
grant select (id, name, name_key, affiliation, author_pid, linkedin, avatar_path, created_at, updated_at)
  on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.profiles to service_role;

-- Lists point at the profile that published them.
alter table public.lists add column profile_id text references public.profiles (id) on delete set null;
create index lists_profile on public.lists (profile_id) where profile_id is not null;
grant select (profile_id) on public.lists to anon, authenticated;

-- Profile photos: 512×512, cropped in the browser. Public read, service-role write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

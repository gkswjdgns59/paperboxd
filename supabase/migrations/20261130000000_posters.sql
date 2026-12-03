-- AI film posters, one per paper. Generated once, then shared by everyone.
create table if not exists public.posters (
  paper_id    text primary key,
  status      text not null default 'generating'
              check (status in ('generating', 'ready', 'failed')),
  image_path  text,
  genre       text,
  style       text,
  film_title  text,
  tagline     text,
  logline     text,
  alt_text    text,
  model       text,
  error       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists posters_created_at_idx on public.posters (created_at);

-- Anyone may read posters; only the Edge Function (service role) writes them.
alter table public.posters enable row level security;

drop policy if exists "Posters are readable by everyone" on public.posters;
create policy "Posters are readable by everyone"
  on public.posters for select
  to anon, authenticated
  using (true);

revoke insert, update, delete on public.posters from anon, authenticated;
grant select on public.posters to anon, authenticated;

-- Public bucket for the generated images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posters', 'posters', true, 5242880, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

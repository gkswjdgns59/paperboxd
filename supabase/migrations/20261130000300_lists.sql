-- Public Favourite Four lists. Writes go only through the `save-list` Edge
-- Function (service role); each list is edited with a secret token that only
-- the owner's browser holds (we store its SHA-256 hash).
create table public.lists (
  id text primary key,
  token_hash text not null,
  name text not null check (char_length(name) between 1 and 60),
  name_key text not null,
  affiliation text check (char_length(affiliation) <= 120),
  source text not null check (source in ('chi', 'all')),
  paper_ids text[] not null check (array_length(paper_ids, 1) = 4),
  papers jsonb not null,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lists_public_recent on public.lists (updated_at desc) where is_public;
create index lists_public_name on public.lists (name_key) where is_public;
create index lists_paper_ids on public.lists using gin (paper_ids);

alter table public.lists enable row level security;
create policy "Public lists are readable" on public.lists
  for select to anon, authenticated using (is_public);

-- Everything except the token hash is readable; nothing is writable.
revoke all on public.lists from anon, authenticated;
grant select (id, name, name_key, affiliation, source, paper_ids, papers, is_public, created_at, updated_at)
  on public.lists to anon, authenticated;
grant select, insert, update, delete on public.lists to service_role;

-- Papers ranked by how many public lists include them.
create view public.popular_papers with (security_invoker = true) as
  select
    p.value ->> 'id' as paper_id,
    (array_agg(p.value order by l.updated_at desc))[1] as paper,
    count(*)::int as picks,
    max(l.updated_at) as last_picked
  from public.lists l
  cross join lateral jsonb_array_elements(l.papers) as p(value)
  where l.is_public
  group by 1;

grant select on public.popular_papers to anon, authenticated;

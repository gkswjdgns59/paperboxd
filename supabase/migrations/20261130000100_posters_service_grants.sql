-- New projects don't expose new tables to the API roles automatically,
-- so the Edge Function's service role needs explicit rights.
grant select, insert, update, delete on public.posters to service_role;

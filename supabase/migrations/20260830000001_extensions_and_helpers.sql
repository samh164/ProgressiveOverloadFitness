-- Extensions and shared helpers used by later migrations.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Keeps `updated_at` current on every row update. Attach with:
--   create trigger set_updated_at before update on <table>
--   for each row execute function set_updated_at();
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles: one row per auth user (CLAUDE.md section 37).

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  preferred_weight_unit text not null default 'kg'
    check (preferred_weight_unit in ('kg', 'lb')),
  default_rest_seconds int not null default 90
    check (default_rest_seconds > 0),
  training_phase text not null default 'maintain'
    check (training_phase in ('gain', 'maintain', 'cut')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

alter table profiles enable row level security;

create policy "profiles_select_own"
  on profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create a profile row the moment a user signs up.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

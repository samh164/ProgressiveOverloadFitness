-- bodyweight_entries (CLAUDE.md sections 30, 37).

create table bodyweight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  measured_at timestamptz not null default now(),
  weight_kg numeric not null check (weight_kg > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on bodyweight_entries
  for each row execute function set_updated_at();

create index bodyweight_entries_user_date_idx
  on bodyweight_entries (user_id, measured_at desc);

alter table bodyweight_entries enable row level security;

create policy "bodyweight_entries_all_own"
  on bodyweight_entries for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- exercises: global imported library (owner_user_id null) plus per-user
-- custom exercises (CLAUDE.md sections 9-10, 37).

create table exercises (
  id uuid primary key default gen_random_uuid(),
  source text,
  source_key text,
  owner_user_id uuid references auth.users (id) on delete cascade,
  name text not null,
  slug text not null,
  primary_muscle text,
  secondary_muscles text[] not null default '{}',
  equipment text,
  force text,
  mechanic text,
  category text,
  level text,
  tracking_mode text not null
    check (tracking_mode in ('weight_reps', 'bodyweight_reps', 'assisted_reps', 'reps_only', 'duration')),
  instructions text[] not null default '{}',
  image_urls text[] not null default '{}',
  load_multiplier numeric not null default 1 check (load_multiplier > 0),
  preferred_increment_kg numeric check (preferred_increment_kg is null or preferred_increment_kg > 0),
  is_custom boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- A custom exercise belongs to a user; a global imported exercise has no owner.
  constraint exercises_custom_ownership check (
    (is_custom and owner_user_id is not null) or
    (not is_custom and owner_user_id is null)
  )
);

create trigger set_updated_at
  before update on exercises
  for each row execute function set_updated_at();

-- Stable dedupe key for repeatable seed imports (source + source_key), scoped
-- to global rows only since custom exercises never set `source`.
create unique index exercises_source_key_uidx
  on exercises (source, source_key)
  where source is not null and source_key is not null;

create index exercises_owner_idx on exercises (owner_user_id);
create index exercises_tracking_mode_idx on exercises (tracking_mode);
create index exercises_name_trgm_idx on exercises using gin (name gin_trgm_ops);

alter table exercises enable row level security;

-- Global exercises are readable by any authenticated user; custom exercises
-- are readable only by their owner (CLAUDE.md section 38).
create policy "exercises_select_global_or_own"
  on exercises for select
  to authenticated
  using (owner_user_id is null or owner_user_id = auth.uid());

create policy "exercises_insert_own_custom"
  on exercises for insert
  to authenticated
  with check (is_custom and owner_user_id = auth.uid());

create policy "exercises_update_own_custom"
  on exercises for update
  to authenticated
  using (is_custom and owner_user_id = auth.uid())
  with check (is_custom and owner_user_id = auth.uid());

create policy "exercises_delete_own_custom"
  on exercises for delete
  to authenticated
  using (is_custom and owner_user_id = auth.uid());

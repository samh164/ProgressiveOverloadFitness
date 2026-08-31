-- exercise_session_metrics, personal_records, progression_targets
-- (CLAUDE.md sections 24-27, 31, 37, 43). These are derived data: safe to
-- recreate/recalculate; raw sets remain the source of truth (section 51).

create table exercise_session_metrics (
  id uuid primary key default gen_random_uuid(),
  session_exercise_id uuid not null unique references session_exercises (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete restrict,
  working_set_count int not null default 0 check (working_set_count >= 0),
  total_reps int check (total_reps is null or total_reps >= 0),
  max_load_kg numeric check (max_load_kg is null or max_load_kg >= 0),
  total_volume_kg numeric check (total_volume_kg is null or total_volume_kg >= 0),
  best_e1rm_kg numeric check (best_e1rm_kg is null or best_e1rm_kg >= 0),
  relative_strength numeric check (relative_strength is null or relative_strength >= 0),
  performance_state text not null
    check (performance_state in (
      'new', 'pr', 'improved', 'recovering', 'stable', 'declined', 'insufficient_data'
    )),
  previous_best_e1rm_kg numeric check (previous_best_e1rm_kg is null or previous_best_e1rm_kg >= 0),
  recent_90d_best_e1rm_kg numeric check (recent_90d_best_e1rm_kg is null or recent_90d_best_e1rm_kg >= 0),
  all_time_best_e1rm_kg numeric check (all_time_best_e1rm_kg is null or all_time_best_e1rm_kg >= 0),
  analysis_version int not null default 1,
  calculated_at timestamptz not null default now()
);

create index exercise_session_metrics_user_exercise_idx
  on exercise_session_metrics (user_id, exercise_id, calculated_at desc);

alter table exercise_session_metrics enable row level security;

create policy "exercise_session_metrics_all_own"
  on exercise_session_metrics for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table personal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete restrict,
  session_exercise_id uuid not null references session_exercises (id) on delete cascade,
  record_type text not null
    check (record_type in (
      'weight', 'rep_at_load', 'estimated_1rm', 'session_volume', 'total_reps', 'relative_strength'
    )),
  value numeric not null,
  secondary_value numeric,
  achieved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on personal_records
  for each row execute function set_updated_at();

create index personal_records_user_exercise_type_idx
  on personal_records (user_id, exercise_id, record_type, achieved_at desc);

alter table personal_records enable row level security;

create policy "personal_records_all_own"
  on personal_records for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table progression_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete restrict,
  source_session_exercise_id uuid not null references session_exercises (id) on delete cascade,
  suggested_weight_kg numeric check (suggested_weight_kg is null or suggested_weight_kg >= 0),
  suggested_rep_min int check (suggested_rep_min is null or suggested_rep_min > 0),
  suggested_rep_max int check (suggested_rep_max is null or suggested_rep_max >= suggested_rep_min),
  suggested_total_rep_delta int,
  reason_code text not null,
  reason_text text not null,
  created_at timestamptz not null default now()
);

create index progression_targets_user_exercise_idx
  on progression_targets (user_id, exercise_id, created_at desc);

alter table progression_targets enable row level security;

create policy "progression_targets_all_own"
  on progression_targets for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

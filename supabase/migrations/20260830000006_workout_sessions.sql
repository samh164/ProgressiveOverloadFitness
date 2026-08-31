-- workout_sessions, session_exercises, sets (CLAUDE.md sections 15, 37).
-- Historical sessions are immutable facts: session_exercises snapshots the
-- template-exercise fields that mattered at the time, independent of later
-- template edits.

create table workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source_template_id uuid references workout_templates (id) on delete set null,
  name text not null,
  status text not null default 'active'
    check (status in ('active', 'completed', 'discarded')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  notes text,
  training_phase_snapshot text not null
    check (training_phase_snapshot in ('gain', 'maintain', 'cut')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint workout_sessions_ended_at_requires_completion check (
    (status = 'active' and ended_at is null) or
    (status <> 'active')
  )
);

create trigger set_updated_at
  before update on workout_sessions
  for each row execute function set_updated_at();

create index workout_sessions_user_date_idx
  on workout_sessions (user_id, started_at desc);
create index workout_sessions_user_status_idx
  on workout_sessions (user_id, status);

alter table workout_sessions enable row level security;

create policy "workout_sessions_all_own"
  on workout_sessions for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table session_exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete restrict,
  source_template_exercise_id uuid references workout_template_exercises (id) on delete set null,
  sort_order int not null,
  superset_group_id uuid,
  notes text,
  rest_seconds int check (rest_seconds is null or rest_seconds > 0),
  target_sets_snapshot int check (target_sets_snapshot is null or target_sets_snapshot > 0),
  target_rep_min_snapshot int check (target_rep_min_snapshot is null or target_rep_min_snapshot > 0),
  target_rep_max_snapshot int check (
    target_rep_max_snapshot is null or target_rep_max_snapshot >= target_rep_min_snapshot
  ),
  preferred_increment_kg_snapshot numeric check (
    preferred_increment_kg_snapshot is null or preferred_increment_kg_snapshot > 0
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on session_exercises
  for each row execute function set_updated_at();

create index session_exercises_session_idx
  on session_exercises (session_id, sort_order);
create index session_exercises_exercise_idx
  on session_exercises (exercise_id);

alter table session_exercises enable row level security;

create policy "session_exercises_all_via_session"
  on session_exercises for all
  to authenticated
  using (
    exists (
      select 1 from workout_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from workout_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

create table sets (
  id uuid primary key default gen_random_uuid(),
  session_exercise_id uuid not null references session_exercises (id) on delete cascade,
  sort_order int not null,
  set_type text not null default 'working'
    check (set_type in ('warmup', 'working', 'backoff', 'drop', 'amrap', 'failure')),
  weight_kg numeric check (weight_kg is null or weight_kg >= 0),
  reps int check (reps is null or reps >= 0),
  duration_seconds int check (duration_seconds is null or duration_seconds >= 0),
  rir numeric check (rir is null or rir between 0 and 10),
  rpe numeric check (rpe is null or rpe between 0 and 10),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on sets
  for each row execute function set_updated_at();

create index sets_session_exercise_idx
  on sets (session_exercise_id, sort_order);

alter table sets enable row level security;

create policy "sets_all_via_session"
  on sets for all
  to authenticated
  using (
    exists (
      select 1 from session_exercises se
      join workout_sessions s on s.id = se.session_id
      where se.id = session_exercise_id and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from session_exercises se
      join workout_sessions s on s.id = se.session_id
      where se.id = session_exercise_id and s.user_id = auth.uid()
    )
  );

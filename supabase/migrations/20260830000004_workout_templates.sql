-- workout_templates + workout_template_exercises (CLAUDE.md sections 13, 37).
-- Editing a template must never rewrite historical sessions; sessions/session
-- exercises snapshot their own copy of this data (see 20260830000006).

create table workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  notes text,
  default_rest_seconds int check (default_rest_seconds is null or default_rest_seconds > 0),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on workout_templates
  for each row execute function set_updated_at();

create index workout_templates_user_idx on workout_templates (user_id, archived);

alter table workout_templates enable row level security;

create policy "workout_templates_all_own"
  on workout_templates for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table workout_template_exercises (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references workout_templates (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete restrict,
  sort_order int not null,
  superset_group_id uuid,
  target_sets int check (target_sets is null or target_sets > 0),
  target_rep_min int check (target_rep_min is null or target_rep_min > 0),
  target_rep_max int check (target_rep_max is null or target_rep_max >= target_rep_min),
  target_rir_min numeric check (target_rir_min is null or target_rir_min >= 0),
  target_rir_max numeric check (target_rir_max is null or target_rir_max >= target_rir_min),
  default_load_kg numeric check (default_load_kg is null or default_load_kg >= 0),
  rest_seconds int check (rest_seconds is null or rest_seconds > 0),
  preferred_increment_kg numeric check (preferred_increment_kg is null or preferred_increment_kg > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on workout_template_exercises
  for each row execute function set_updated_at();

create index workout_template_exercises_template_idx
  on workout_template_exercises (template_id, sort_order);
create index workout_template_exercises_exercise_idx
  on workout_template_exercises (exercise_id);

alter table workout_template_exercises enable row level security;

create policy "workout_template_exercises_all_via_template"
  on workout_template_exercises for all
  to authenticated
  using (
    exists (
      select 1 from workout_templates t
      where t.id = template_id and t.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from workout_templates t
      where t.id = template_id and t.user_id = auth.uid()
    )
  );

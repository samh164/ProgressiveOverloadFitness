-- programs + program_workouts (CLAUDE.md sections 14, 37).

create table programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  notes text,
  is_active boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on programs
  for each row execute function set_updated_at();

create index programs_user_idx on programs (user_id, archived);

alter table programs enable row level security;

create policy "programs_all_own"
  on programs for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table program_workouts (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs (id) on delete cascade,
  workout_template_id uuid not null references workout_templates (id) on delete restrict,
  sort_order int not null,
  weekday_hint int check (weekday_hint is null or weekday_hint between 0 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
  before update on program_workouts
  for each row execute function set_updated_at();

create index program_workouts_program_idx on program_workouts (program_id, sort_order);
create index program_workouts_template_idx on program_workouts (workout_template_id);

alter table program_workouts enable row level security;

create policy "program_workouts_all_via_program"
  on program_workouts for all
  to authenticated
  using (
    exists (
      select 1 from programs p
      where p.id = program_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from programs p
      where p.id = program_id and p.user_id = auth.uid()
    )
  );

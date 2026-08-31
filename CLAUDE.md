# CLAUDE.md

## 1. Purpose of This File

This file is the single source of truth for this project.

Claude Code must read this file before making significant changes and must treat it as the authoritative product, UX, architecture, data-model, progression-engine, testing, and implementation specification.

Do not create `AGENTS.md`, `SKILLS.md`, additional planning Markdown files, architecture Markdown files, roadmap Markdown files, or a `/docs` specification tree. Keep project knowledge here.

If a framework-generated `README.md` already exists, it may remain minimal, but it is not a source of truth. Do not move requirements out of this file.

When a material implementation decision changes the product, architecture, database, workout behavior, progression rules, or roadmap, update this file in the same change.

The project should always be understandable and resumable by a new Claude Code session using only the repository and this file.

---

## 2. Product Definition

Build a personal, mobile-first progressive-overload resistance-training application.

The application is currently for one user and personal use. It should be designed cleanly enough that multi-user support remains technically possible, but V1 must not become a trainer SaaS, social network, marketplace, nutrition platform, or enterprise product.

The product should feel like a faster, smarter version of a simple workout logger such as Strong:

- very fast workout entry
- large searchable exercise library
- completely custom workouts and training splits
- saved workout templates
- empty/ad-hoc workouts
- sets, reps, weights, notes, rest timers, supersets
- complete historical workout memory
- progressive-overload analysis
- clear comparison with the previous session
- clear comparison with recent and all-time best performance
- useful encouragement based on real numbers
- simple 7-day, 30-day, 90-day, and all-time progress views
- bodyweight-aware strength context for a weight-loss phase

The key product advantage is not AI.

The key product advantage is **high-quality workout history plus useful deterministic performance analysis**.

The application must remember enough historical context to say things like:

> Today: 80 kg × 8
> Previous session: 75 kg × 8
> Recent 90-day best: 90 kg × 7
> You improved by 5 kg from your previous session and are now 10 kg below your recent peak.

It should help the user see that a temporary performance drop does not erase previous capability.

---

## 3. Core Product Loop

The primary loop is:

1. Open the app.
2. Immediately see current/recent training progress.
3. Tap **Start Empty Workout** or choose a saved workout.
4. Add exercises from a large searchable exercise library.
5. Log sets with minimal taps.
6. View previous performance while logging.
7. Use a rest timer automatically or manually.
8. Add/remove/reorder exercises and sets at any time.
9. Group exercises into supersets.
10. Add workout or exercise notes.
11. Finish the workout.
12. See a deterministic performance summary.
13. See improvements, regressions, PRs, recent peaks, and progression opportunities.
14. Return on the next training day and immediately see the relevant history again.

The active workout flow is the most important part of the application.

If a feature makes logging slower without providing meaningful value, do not add it.

---

## 4. Terminology

Use these terms consistently in code, database names, UI copy, and comments.

### Exercise

A movement such as Barbell Bench Press, Incline Dumbbell Press, Cable Lateral Raise, Leg Press, or Pull-Up.

### Workout Template

A reusable collection of exercises, e.g. `Push A`.

A template defines what the user intends to perform.

### Program / Split

An ordered collection of workout templates, e.g.:

- Push / Pull / Legs
- Upper / Lower
- Chest + Back / Legs / Shoulders + Arms
- Custom split

### Workout Session

A real performed workout on a specific date.

A session records what actually happened.

Historical sessions are immutable historical facts. Editing a workout template must never rewrite old sessions.

### Session Exercise

One exercise as performed inside one workout session.

### Set

A single recorded effort within a session exercise.

### Working Set

A set used for meaningful performance/progression analysis.

### Warm-Up Set

A preparatory set excluded from primary progressive-overload comparisons and PRs by default.

### Progressive Overload

The gradual increase or improvement of the training stimulus over time.

Progression is not limited to adding weight. It may include:

- more weight for similar reps
- more reps at the same weight
- more quality work at the same load
- improved estimated strength
- better performance at a lower bodyweight
- reaching the top of a prescribed rep range before increasing load

### Recent Peak

The best relevant performance inside a rolling recent window.

Default recent window: 90 days.

### Historical Best

The user's all-time best relevant performance for an exercise.

---

## 5. V1 Scope

V1 must include the following.

### Required

- personal account/authentication
- mobile-first responsive web app
- installable/PWA-friendly experience where practical
- dashboard
- start empty workout
- start saved workout
- large searchable exercise library
- custom exercises
- workout templates
- programs/splits
- exercise ordering
- set ordering
- weight entry
- reps entry
- set types
- notes
- supersets
- workout timer
- rest timer
- automatic rest timer after completing a set
- configurable default rest durations
- workout persistence if page/app is accidentally closed
- previous-session performance
- recent peak performance
- all-time best performance
- exercise history
- workout history
- bodyweight logging
- 7-day, 30-day, 90-day, and all-time views
- performance comparison
- progressive-overload target recommendations
- PR detection
- cut-aware progression
- workout completion summary
- edit a completed session with explicit user action
- archive workout templates/programs without deleting history

### Explicitly Out of Scope for V1

Do not build these unless this file is later changed:

- calorie tracking
- meal plans
- macro tracking
- barcode food scanning
- Apple Health
- Google Fit
- Garmin
- Strava
- smartwatch apps
- trainer/client management
- group fitness management
- social feed
- messaging
- subscriptions
- payments
- public profiles
- leaderboards
- exercise form computer vision
- video coaching
- live coaching
- AI-generated daily programs
- automated medical advice
- injury diagnosis
- supplement recommendations

---

## 6. Design Philosophy

The app is used in a gym, often one-handed, between sets, while the user is tired.

Design for that reality.

### Core UX principles

- mobile-first
- dark-mode-first, while still supporting light mode
- fast
- low cognitive load
- large touch targets
- minimal typing
- minimal modal usage
- minimal navigation during a workout
- strong visual hierarchy
- previous performance visible without navigating away
- current exercise visually dominant
- completed sets clearly distinguishable
- timers easy to see but not obstructive
- accidental refresh/close must not destroy an active workout
- no decorative dashboard clutter
- no motivational quote filler
- no generic SaaS analytics cards merely to fill space
- no gamification that is not based on actual training performance

Prefer useful numbers over decorative graphics.

---

## 7. Technical Stack

Use a simple, maintainable web stack.

### Required stack

- Next.js using the App Router
- React
- TypeScript with strict mode
- Tailwind CSS
- PostgreSQL
- Supabase database
- Supabase Auth
- Supabase Row Level Security
- Vercel-compatible deployment architecture

### Preferred supporting tools

Use only when they materially improve maintainability:

- Zod for runtime validation
- React Hook Form where forms justify it
- TanStack Query only if server/client caching complexity warrants it
- Recharts for simple charts
- date-fns for date handling
- a small accessible component primitive library where useful

Do not add dependencies solely because they are fashionable.

### Do not introduce

Unless a real requirement later demands them:

- microservices
- Redis
- Kafka
- GraphQL
- Kubernetes
- separate backend service
- event buses
- complex CQRS
- unnecessary state-management frameworks

The application should be deployable as one Next.js application backed by Supabase.

---

## 8. Application Architecture Rules

Keep boundaries clear.

### UI Layer

Responsible for:

- display
- input
- interaction
- loading states
- error states
- empty states

UI components must not contain the authoritative progressive-overload algorithm.

### Domain Layer

Responsible for:

- progression calculations
- workout metrics
- PR detection
- comparison logic
- next-target generation
- cut-aware interpretation
- exercise/session calculations

Domain functions must be deterministic, testable, and independent from React.

### Data Layer

Responsible for:

- Supabase queries
- persistence
- authorization-aware access
- mapping database rows to domain objects

Do not scatter raw Supabase calls throughout presentation components.

### AI Layer

AI is optional assistance layered on top of deterministic data.

V1 must work correctly without an AI API key.

If an AI coach is later enabled, it may:

- explain deterministic results
- summarize recent training
- answer questions from stored workout history
- make non-authoritative suggestions

It must not:

- invent workout history
- invent PRs
- overwrite training records
- become the authoritative progression calculator
- diagnose injuries
- provide medical treatment

---

## 9. Exercise Library

V1 requires a broad exercise library.

### Preferred initial source

Use the open/public-domain `yuhonas/free-exercise-db` dataset or a verified compatible upstream/fork.

At the time this specification was written, it provided 800+ structured exercises including fields such as:

- name
- force
- level
- mechanic
- equipment
- primary muscles
- secondary muscles
- instructions
- category
- images

The project should import the exercise data into its own database.

Do **not** make workout creation dependent on the GitHub repository being online at runtime.

### Import strategy

Create a repeatable seed/import script that:

1. fetches or reads the dataset during development/build administration
2. validates incoming data
3. maps it into the application's canonical exercise schema
4. upserts by stable source key
5. never overwrites user-created custom exercises
6. can be rerun safely

### Runtime rule

Normal users search the local Supabase exercise table.

The app should not call GitHub every time the exercise picker opens.

### Custom exercises

The user must be able to create a custom exercise if the library does not contain what they need.

Custom exercise fields:

- name
- primary muscle
- secondary muscles
- equipment
- tracking mode
- notes
- preferred load increment
- optional image

---

## 10. Exercise Tracking Modes

Not every exercise is meaningfully tracked with the same fields.

Each exercise must have a `tracking_mode`.

Support at least:

### `weight_reps`

Examples:

- bench press
- dumbbell curl
- leg press
- cable row

Record:

- load
- reps

### `bodyweight_reps`

Examples:

- pull-up
- push-up
- dip

Record:

- reps
- optional added load

### `assisted_reps`

Examples:

- assisted pull-up

Record:

- assistance load
- reps

For assisted movements, lower assistance may represent improvement.

### `reps_only`

For movements where external load is not relevant.

### `duration`

Examples:

- plank

Record duration.

The data model should be extensible for distance/cardio later, but V1 does not need a full cardio tracker.

---

## 11. Weight Semantics

Internally store load in kilograms.

The UI may display kilograms or pounds based on user preference.

Conversions must not lose unreasonable precision.

### Dumbbells

For dumbbell exercises, the displayed/stored load represents the weight of **one dumbbell** unless the exercise is explicitly configured otherwise.

Do not silently double dumbbell weight for display.

Volume calculations may use an exercise `load_multiplier` where appropriate.

Default examples:

- barbell: 1
- machine/cable stack: 1
- one dumbbell recorded per hand for bilateral dumbbell movements: 2
- unilateral dumbbell movement: 1

The user may override unusual equipment semantics.

Do not present tonnage as perfectly comparable across all machines. It is an intra-exercise trend metric, not a universal physiological truth.

---

## 12. Set Types

Support these set types:

- `warmup`
- `working`
- `backoff`
- `drop`
- `amrap`
- `failure`

Default set type: `working`.

### Analysis rules

- Warm-up sets are excluded from primary PR and progression calculations.
- Working, backoff, AMRAP, and failure sets may contribute to total work.
- Drop sets contribute to session work but should not automatically be compared one-to-one with a straight working set.
- The app should not reward junk volume simply because tonnage increased.

---

## 13. Workout Templates

The user can create reusable workout templates.

A template supports:

- name
- optional description/notes
- ordered exercises
- target number of sets per exercise
- optional target rep minimum
- optional target rep maximum
- optional target RIR range
- optional default load
- exercise notes
- rest duration
- superset group
- preferred load increment
- archived state

### Template editing rule

Changing a template only changes future workouts.

Historical sessions must retain the exercise order, notes, loads, reps, and metadata recorded at that time.

### Save-from-session

After an empty/ad-hoc workout, the user may save the performed structure as a reusable template.

---

## 14. Programs / Splits

The user can group templates into a program/split.

A program supports:

- name
- notes
- ordered workout templates
- optional weekday hints
- active/inactive state

Example:

`Push / Pull / Legs`

1. Push A
2. Pull A
3. Legs A
4. Push B
5. Pull B
6. Legs B

V1 does not need automatic periodization or enforced calendar scheduling.

The program is guidance, not a prison.

The user must always be able to:

- start another saved workout
- start an empty workout
- skip a planned workout
- perform workouts out of order

---

## 15. Active Workout Experience

This screen is the core of the product.

### Header

Show:

- workout name
- elapsed workout timer
- finish button
- optional session notes control

### Exercise Card

For every exercise show:

- exercise name
- muscle/equipment summary where useful
- exercise note
- superset label if applicable
- previous-session summary
- recent 90-day best
- optional all-time best
- list of sets
- add set
- exercise menu

### Set Row

Keep it compact.

Show:

- set number
- set type
- previous comparable value
- weight
- reps
- optional RIR/RPE
- completed toggle

When possible, prefill the new set using the previous comparable set.

The user should be able to overwrite it immediately.

### Previous column

For a normal load/reps exercise, a row may display:

`Previous: 80 × 8`

beside editable current fields.

### Completing a set

On completion:

1. validate input
2. save quickly
3. visually mark complete
4. start rest timer if enabled
5. update current workout metrics locally
6. never block the user waiting on a slow animation

Use optimistic interaction carefully while still preserving data integrity.

---

## 16. Supersets

The user must be able to group two or more session exercises into a superset.

A superset is represented by a shared `superset_group_id`.

UI examples:

- A1
- A2
- A3

Allow:

- creating a superset
- adding/removing an exercise from it
- reordering within it
- breaking the superset apart

Rest timer behavior may occur at the end of the superset round rather than after every individual movement.

Keep V1 implementation simple and predictable.

---

## 17. Timers

### Workout Timer

Starts when a workout session starts.

It records actual elapsed workout time.

Requirements:

- survives refresh/reopen
- based on timestamps, not only an in-memory counter
- pauses only if explicit pause functionality is implemented
- final duration stored when workout is finished

### Rest Timer

May start automatically when a set is marked complete.

Configuration hierarchy:

1. session exercise override
2. template exercise default
3. exercise personal default
4. global user default

Default global rest time: 90 seconds.

Suggested reasonable preset buttons:

- 60 sec
- 90 sec
- 120 sec
- 180 sec

The timer must support:

- pause
- resume
- skip
- add 15 sec
- subtract 15 sec
- restart

Where supported by browser/PWA capabilities, provide a notification or clear alert when rest time ends.

Do not require the app to remain visually focused for the timer to remain accurate.

---

## 18. Active Workout Persistence

An active workout must survive:

- refresh
- accidental tab close
- temporary network failure
- returning to the app shortly afterward

Persist active-workout state in the database frequently.

Use a lightweight local persistence strategy such as local storage or IndexedDB for immediate recovery where appropriate.

The server/database remains the canonical durable record.

Do not allow local and server state to silently create duplicate sessions.

Use a stable workout-session ID from the beginning of the workout.

---

## 19. Workout Completion

When the user taps Finish Workout:

1. verify there is at least one meaningful completed set
2. allow the user to discard or continue if the session is empty
3. save final notes
4. set `ended_at`
5. mark session complete
6. calculate deterministic exercise metrics
7. calculate session-level metrics
8. calculate PRs
9. calculate progression states
10. calculate next-session targets
11. display results immediately

Do not make the completion screen dependent on an LLM.

---

## 20. Progressive Overload Philosophy

The progression engine must use multiple signals.

Do not reduce progressive overload to `sets × reps × load`.

Volume/tonnage is useful but is not the sole measure of improvement.

A user can improve by:

- lifting more weight for similar reps
- performing more reps at the same load
- performing the same work with more reps in earlier/top sets
- increasing estimated strength
- achieving a rep-range target and moving to the next load
- maintaining absolute strength while losing bodyweight
- recovering toward a previous peak after a temporary reduction

The engine must prioritize like-for-like comparisons.

Compare an exercise to the same exercise, with the same tracking mode, and preferably similar set structures.

Do not compare machine-stack numbers across unrelated exercises.

---

## 21. Evidence-Informed Progression Rules

The implementation should reflect mainstream resistance-training principles without pretending there is one perfect algorithm.

Evidence informing this design includes:

- ACSM progression guidance: when a trainee exceeds the target repetitions at the current load, increasing load is appropriate; historical ACSM guidance describes load increases broadly in the 2–10% range depending on the exercise and muscle group.
- Current resistance-training guidance emphasizes consistency, goal-specific loading, sufficient weekly work, and gradual progression.
- Autoregulated approaches using performance, RPE/RIR, or related feedback are viable for strength progression and can account for day-to-day readiness.
- Energy restriction tends to impair lean-mass gains more than strength gains; resistance training during weight loss can preserve lean mass and strength.
- Therefore, a weight-loss phase should not automatically switch the user into "maintenance-only" training. The app should still allow and encourage earned progression.

Do not hard-code claims that every person must gain weight every session.

Progression is earned from performance.

---

## 22. Default Progression Method: Double Progression

For exercises with a configured rep range, use double progression as the default recommendation model.

Example target:
`3 sets × 8–12 reps`

### Rule A: Build reps first

If the user has not reached the top of the rep range across the prescribed working sets, keep the load broadly stable and target additional reps.

Example:

Previous:

- 80 × 10
- 80 × 9
- 80 × 8

Current:

- 80 × 10
- 80 × 10
- 80 × 9

Result:

- improved
- same load
- +2 total reps
- next target: 80 kg and attempt to add at least 1 total rep

### Rule B: Increase load after earning it

If the user reaches the top of the rep range across all primary working sets with acceptable effort/quality, recommend the next sensible load increment.

Example:
Target: 3 × 8–12

Current:

- 80 × 12
- 80 × 12
- 80 × 12

Next:

- increase load by the smallest sensible increment
- expected reps may return toward the lower end of the range

### RIR/RPE

RIR is optional in V1.

When RIR is available, avoid recommending a load increase solely because a user barely completed the top of a range at obvious failure across every set.

A practical default:

- load increase is strongly supported when all target sets reach the upper rep boundary with roughly 1+ RIR
- if RIR is unrecorded, use repetition/load history alone
- failure training is not required for progression

---

## 23. Load Increment Rules

Load increments must be configurable because gym equipment varies.

Each exercise may have `preferred_increment_kg`.

If no custom increment exists, choose the smallest practical increment rather than blindly applying a large percentage.

### Default philosophy

Upper-body movements:

- favor approximately 1–2.5% increases where equipment allows
- otherwise use the smallest available dumbbell/machine increment

Lower-body/large compound movements:

- favor approximately 2–5% increases where equipment allows

Do not force an exact percentage if the gym's equipment increments make it impossible.

Historical ACSM guidance permits a broader 2–10% increase after the current repetition target is exceeded; this app should usually prefer conservative real-world jumps to maintain momentum.

Examples:

- barbell bench: +2.5 kg total may be appropriate
- squat/deadlift: +2.5 to +5 kg may be appropriate
- dumbbell lateral raise: next available dumbbell may be a relatively large percentage, so adding reps first is preferable
- cable machine: use next stack increment when earned

The user may always override the suggestion.

---

## 24. Performance Metrics

Calculate these where appropriate.

### Per Exercise Session

- completed working sets
- total reps
- maximum load
- heaviest successful set
- best reps at each load
- total load volume
- best estimated 1RM
- average load across working sets
- average reps across working sets
- top-set performance
- session notes

### Estimated 1RM

Use a simple, transparent estimate.

Default formula: Epley

`e1RM = weight × (1 + reps / 30)`

Use for load/repetition exercises.

Avoid overemphasizing e1RM for very high-rep sets.

Recommended:

- calculate normally up to 12 reps
- allow display up to 15 reps with a lower-confidence indicator
- do not treat 25-rep e1RM estimates as equivalent to low-rep strength tests

Estimated 1RM is a trend metric, not a literal prediction.

### Volume

For standard load/reps sets:

`volume = normalized load × reps × load_multiplier`

Use intra-exercise comparisons carefully.

Do not claim that more volume always means better training.

---

## 25. Personal Record Types

Track multiple PR categories.

### Weight PR

Highest completed external load for at least one valid rep.

### Rep PR at Load

Highest reps ever completed at a given load.

### Estimated 1RM PR

Highest valid e1RM.

### Session Volume PR

Highest meaningful session volume for that exercise.

### Total Rep PR

Highest completed working reps in a comparable session.

### Relative Strength PR

When bodyweight data is available:

`relative_strength = best_e1RM / bodyweight`

This is particularly useful during a weight-loss phase.

Warm-up sets do not create PRs.

Assisted exercises require inverse interpretation:

- lower assistance with same/higher reps is an improvement

---

## 26. Previous, Recent, and Historical Comparison

For every exercise, retain three contexts.

### Previous Session

The immediately preceding completed session containing that exercise.

### Recent Best

Best relevant performance in the last 90 days by default.

### All-Time Best

Best relevant performance across all recorded history.

The UI should make these distinctions clear.

Example:

**Today**
80 kg × 8

**Previous**
75 kg × 8

**90D Best**
90 kg × 7

**All-Time**
95 kg × 5

Interpretation:

- improved versus previous
- still below recent peak
- below all-time best

This is intentional.

The app should preserve the motivating context of prior capability.

---

## 27. Exercise Performance State

Calculate a deterministic state after each completed exercise.

Possible states:

- `new`
- `pr`
- `improved`
- `recovering`
- `stable`
- `declined`
- `insufficient_data`

### Priority order

1. PR
2. improved/recovering
3. stable
4. declined
5. insufficient data

### PR

Set when at least one meaningful PR is achieved.

### Improved

Use like-for-like evidence such as:

- higher load for equal or greater reps
- same load with more reps
- best e1RM materially higher than previous
- more reps across comparable sets without reducing load

A practical e1RM improvement threshold:

- at least ~1.5% over the previous comparable session, unless a clearer direct load/rep improvement exists

### Recovering

Use when:

- current performance improved materially versus previous
- but remains below a recent 90-day peak

Example:
previous e1RM: 95
today e1RM: 100
90-day peak: 108

State: `recovering`

UI:

> Up from your last session. You are moving back toward your 90-day best.

### Stable

Use when:

- performance is broadly within normal variation
- no meaningful PR/improvement/decline exists

Approximate neutral band:

- best e1RM within roughly ±2% of previous
- no obvious direct rep/load win or loss

### Declined

A single lower session may be labeled as a lower performance session, but the app must avoid turning one bad day into a "declining trend".

Exercise session state may be `declined` when:

- best comparable e1RM is >3% below previous, or
- clearly less load/reps across comparable work

However, a **trend decline** should require:

- at least 2 consecutive meaningful declines, or
- 2 of the last 3 comparable sessions materially below baseline

Use language such as:

> Below your last session today.

Do not use dramatic language such as:

> You are losing strength.

unless enough history supports that conclusion.

---

## 28. Trend Analysis

For 30-day and 90-day views, compute exercise trends using completed comparable sessions.

Possible trend labels:

- improving
- stable
- recovering
- declining
- insufficient data

Use a robust metric such as best session e1RM plus direct rep/load wins.

Do not use only total tonnage because set count changes can distort the result.

A simple V1 trend approach:

1. collect recent exercise sessions
2. compute best e1RM or equivalent performance score per session
3. compare early and late portions of the selected window
4. combine with direct load/rep PR events
5. require multiple sessions before declaring a trend

Minimum useful sample:

- 3 completed sessions for a trend label
- otherwise `insufficient data`

---

## 29. Cut / Weight-Loss Training Mode

The app must explicitly support progressing while bodyweight is decreasing.

The existence of a calorie deficit does **not** automatically mean the user should stop trying to become stronger.

Evidence suggests energy restriction can impair lean-mass gains while strength gains may still occur, and resistance training during weight loss helps preserve lean mass and improves strength outcomes compared with diet alone.

### Training phase setting

Support:

- `gain`
- `maintain`
- `cut`

Default: `maintain`

This setting changes interpretation and recommendation tone, not the historical facts.

V1 does not need calorie tracking.

### Cut-mode objective

Priorities:

1. preserve training quality
2. preserve or increase absolute strength where possible
3. continue earned progressive overload
4. track relative strength as bodyweight falls
5. avoid unnecessary load reductions after one poor session
6. avoid forcing extra junk volume to manufacture "progress"

### Cut-mode progression

Use the same double-progression engine.

When progression is earned:

- still recommend more reps or more load
- prefer smaller load jumps when available
- use microloading where practical

Example:
80 kg × 12/12/12 is achieved during a cut.

Do not say:

> You are cutting, maintain 80 kg.

Instead:

> Target achieved. Increase to the next practical load and work from the lower end of the rep range.

### Relative strength

If the user has recent bodyweight entries, show:

`best e1RM / bodyweight`

If bodyweight decreases while absolute strength stays stable, this is positive.

Example:

- Week 1: 84 kg bodyweight, 100 kg e1RM → 1.19× BW
- Week 8: 80 kg bodyweight, 100 kg e1RM → 1.25× BW

The app should recognize:

> Absolute strength held while bodyweight decreased; relative strength improved.

### Avoid knee-jerk deloads

During a cut, daily performance may fluctuate.

Do not recommend a load reduction after one bad session.

Only suggest backing off when:

- the same exercise materially underperforms for 2–3 comparable sessions
- and the decline is large enough to matter
- or the user explicitly reports fatigue/pain/illness through notes or future readiness fields

A conservative reset suggestion may be approximately 5–7.5% when repeated failure persists.

The user remains in control.

### Bodyweight data freshness

Use a recent bodyweight entry, preferably within 3 days of the session.

If no recent bodyweight exists, do not fabricate relative strength.

---

## 30. Bodyweight Tracking

V1 needs simple bodyweight entries.

Fields:

- date/time
- bodyweight
- unit preference
- optional note

Store normalized kilograms.

Dashboard may show:

- latest bodyweight
- 7-day average when enough measurements exist
- 30-day trend
- 90-day trend

Do not turn V1 into a nutrition tracker.

Weight-loss interpretation should rely on actual logged bodyweight, not an assumed calorie deficit.

---

## 31. Next-Session Target Generation

Generate a suggested target after each exercise.

This is a suggestion, not an enforced prescription.

### If rep range exists

#### Case 1: Below top of range

Keep load and target +1 total rep across working sets where realistic.

#### Case 2: Top of range across all target working sets

Recommend next load increment.

#### Case 3: Load increased but reps dropped within the intended range

Treat this as valid progression.

Example:
Previous:
80 × 12/12/12

Today:
82.5 × 9/9/8

Do not mark this as regression merely because reps decreased.

#### Case 4: Repeated underperformance

If performance is materially down for 2–3 sessions:

- recommend repeating the load first
- if still failing, suggest a small reset
- preserve historical peak in the display

### If no rep range exists

Use recent history to suggest:

- same load +1 rep, or
- next load increment after repeated strong performance

Never require a target for an empty/ad-hoc workout.

---

## 32. Comparison Logic for Unequal Sets

Real workouts are messy.

The user may perform:

- 3 sets last time
- 4 sets today
- different loads within the same session
- a top set plus backoffs

Do not blindly compare aggregate volume.

Use:

1. best comparable set
2. best e1RM
3. reps at matched loads
4. prescribed primary working sets where available
5. total working-set volume only as supporting context

Example:
Last time:
100 × 8
90 × 10
90 × 9

Today:
102.5 × 8
90 × 10

Even with fewer total sets, the heavier top set may represent strength progression.

Report the nuance rather than reducing everything to one score.

---

## 33. Notes

Support:

- workout-session notes
- session-exercise notes
- template-exercise notes

Examples:

- "Bench felt heavy today"
- "Seat position 4"
- "Use neutral handle"
- "Left shoulder felt uncomfortable"
- "Machine stack numbers changed"

Notes are user-authored facts.

Do not automatically interpret pain as a diagnosis.

If future AI coaching uses notes mentioning injury/pain, it should use conservative, non-medical language.

---

## 34. Dashboard

Keep the dashboard simple and actionable.

### Primary CTA

**Start Empty Workout**

This should be highly visible.

Also show quick access to:

- most likely next saved workout
- recent workout templates

### Current Progress

Show useful compact information:

- workouts completed this week
- latest bodyweight
- recent PR count
- recent training streak/consistency
- exercises improving
- exercises stable
- exercises recovering
- exercises with repeated decline

### Time Filters

Support:

- 7D
- 30D
- 90D
- All

### Recent Sessions

Show:

- workout name
- date
- duration
- total working sets
- meaningful highlight

Do not overfill the dashboard with charts.

---

## 35. Exercise History Screen

For each exercise show:

### Header

- exercise name
- latest performance
- 90-day best
- all-time best
- current progression state

### History

Chronological sessions showing:

- date
- sets
- weight/reps
- best e1RM
- volume
- PR markers
- notes

### Chart

Default chart:

- best e1RM over time for weight/reps exercises

Optional alternate:

- max load
- volume
- total reps

### Context

Clearly surface:

- previous session
- recent peak
- all-time peak

A user should not need to remember what they lifted three weeks ago.

---

## 36. Workout Completion Summary

After finishing a workout show:

### Session Summary

- duration
- exercises completed
- working sets
- total reps
- volume where meaningful
- PR count

### Exercise Results

Each exercise receives one concise result.

Examples:

> Incline Dumbbell Press — Improved
> Same 36 kg load, +2 total reps versus last session.

> Bench Press — Recovering
> +5 kg versus your previous session. Your 90-day best is still 5 kg higher.

> Cable Row — Stable
> Performance was within your normal recent range.

> Squat — Below Previous
> Best estimated strength was 4% below last session. One lower session is not treated as a declining trend.

### Overall

Summarize:

- what improved
- what remained stable
- what was below previous
- what returned toward a past peak
- next targets

Do not shame the user.

Use neutral, factual language.

---

## 37. Database Model

Use normalized PostgreSQL tables.

Exact migration syntax may evolve, but preserve these domain concepts.

### `profiles`

- `id uuid primary key` references auth user
- `display_name text`
- `preferred_weight_unit text` (`kg`/`lb`)
- `default_rest_seconds int`
- `training_phase text` (`gain`/`maintain`/`cut`)
- `created_at timestamptz`
- `updated_at timestamptz`

### `exercises`

Global imported exercises and user custom exercises.

Fields:

- `id uuid primary key`
- `source text nullable`
- `source_key text nullable`
- `owner_user_id uuid nullable`
- `name text`
- `slug text`
- `primary_muscle text nullable`
- `secondary_muscles text[]`
- `equipment text nullable`
- `force text nullable`
- `mechanic text nullable`
- `category text nullable`
- `level text nullable`
- `tracking_mode text`
- `instructions text[]`
- `image_urls text[]`
- `load_multiplier numeric default 1`
- `preferred_increment_kg numeric nullable`
- `is_custom boolean`
- `archived boolean default false`
- timestamps

Global imported exercises have `owner_user_id = null`.

Custom exercises belong to one user.

Create a uniqueness strategy for `source + source_key`.

### `workout_templates`

- `id uuid`
- `user_id uuid`
- `name text`
- `notes text nullable`
- `default_rest_seconds int nullable`
- `archived boolean`
- timestamps

### `workout_template_exercises`

- `id uuid`
- `template_id uuid`
- `exercise_id uuid`
- `sort_order int`
- `superset_group_id uuid nullable`
- `target_sets int nullable`
- `target_rep_min int nullable`
- `target_rep_max int nullable`
- `target_rir_min numeric nullable`
- `target_rir_max numeric nullable`
- `default_load_kg numeric nullable`
- `rest_seconds int nullable`
- `preferred_increment_kg numeric nullable`
- `notes text nullable`
- timestamps

### `programs`

- `id uuid`
- `user_id uuid`
- `name text`
- `notes text nullable`
- `is_active boolean`
- `archived boolean`
- timestamps

### `program_workouts`

- `id uuid`
- `program_id uuid`
- `workout_template_id uuid`
- `sort_order int`
- `weekday_hint int nullable`
- timestamps

### `workout_sessions`

- `id uuid`
- `user_id uuid`
- `source_template_id uuid nullable`
- `name text`
- `status text` (`active`/`completed`/`discarded`)
- `started_at timestamptz`
- `ended_at timestamptz nullable`
- `notes text nullable`
- `training_phase_snapshot text`
- timestamps

### `session_exercises`

Snapshot the performed exercise context.

- `id uuid`
- `session_id uuid`
- `exercise_id uuid`
- `source_template_exercise_id uuid nullable`
- `sort_order int`
- `superset_group_id uuid nullable`
- `notes text nullable`
- `rest_seconds int nullable`
- `target_sets_snapshot int nullable`
- `target_rep_min_snapshot int nullable`
- `target_rep_max_snapshot int nullable`
- `preferred_increment_kg_snapshot numeric nullable`
- timestamps

### `sets`

- `id uuid`
- `session_exercise_id uuid`
- `sort_order int`
- `set_type text`
- `weight_kg numeric nullable`
- `reps int nullable`
- `duration_seconds int nullable`
- `rir numeric nullable`
- `rpe numeric nullable`
- `is_completed boolean`
- `completed_at timestamptz nullable`
- timestamps

### `bodyweight_entries`

- `id uuid`
- `user_id uuid`
- `measured_at timestamptz`
- `weight_kg numeric`
- `notes text nullable`
- timestamps

### `exercise_session_metrics`

Store post-completion calculated snapshots for fast history access.

- `id uuid`
- `session_exercise_id uuid unique`
- `user_id uuid`
- `exercise_id uuid`
- `working_set_count int`
- `total_reps int nullable`
- `max_load_kg numeric nullable`
- `total_volume_kg numeric nullable`
- `best_e1rm_kg numeric nullable`
- `relative_strength numeric nullable`
- `performance_state text`
- `previous_best_e1rm_kg numeric nullable`
- `recent_90d_best_e1rm_kg numeric nullable`
- `all_time_best_e1rm_kg numeric nullable`
- `analysis_version int`
- `calculated_at timestamptz`

### `personal_records`

PR event log.

- `id uuid`
- `user_id uuid`
- `exercise_id uuid`
- `session_exercise_id uuid`
- `record_type text`
- `value numeric`
- `secondary_value numeric nullable`
- `achieved_at timestamptz`
- timestamps

### `progression_targets`

Optional stored recommendation for the next performance.

- `id uuid`
- `user_id uuid`
- `exercise_id uuid`
- `source_session_exercise_id uuid`
- `suggested_weight_kg numeric nullable`
- `suggested_rep_min int nullable`
- `suggested_rep_max int nullable`
- `suggested_total_rep_delta int nullable`
- `reason_code text`
- `reason_text text`
- `created_at timestamptz`

Do not store AI prose as the sole explanation of progression.

---

## 38. Database Integrity

### Foreign Keys

Use proper foreign keys and sensible cascading behavior.

Historical workout records should not disappear because a template is archived.

### Deletion

Prefer archival/soft deletion for:

- templates
- programs
- custom exercises referenced in history

Completed workout sessions should require explicit user action to delete.

### Indexes

Create indexes for common queries, including:

- workout sessions by user/date
- session exercises by session/order
- sets by session exercise/order
- exercise metrics by user/exercise/date
- bodyweight by user/date
- PRs by user/exercise/type/date
- templates by user/archive state

### Row Level Security

Enable RLS on user-owned tables.

A user must only access their own:

- profiles
- templates
- programs
- sessions
- sets through owned sessions
- bodyweight
- PRs
- progression targets

Global exercise rows may be readable by authenticated users.

Custom exercises are readable only by their owner.

Never expose the Supabase service-role key to browser code.

---

## 39. Authentication

V1 is personal use but should still have secure authentication.

Use Supabase Auth.

Prefer simple:

- email/password or
- magic link

Do not build social-login complexity unless explicitly requested.

The app may assume one primary personal account in product UX, but authorization must still be implemented correctly.

---

## 40. Routes / Screens

A clean initial route structure may be:

- `/` dashboard
- `/workout/new` start empty workout
- `/workout/[sessionId]` active workout
- `/workout/[sessionId]/summary` completed summary
- `/history` workout history
- `/history/[sessionId]` workout detail
- `/exercises` exercise library
- `/exercises/[exerciseId]` exercise history/detail
- `/templates` saved workouts
- `/templates/[templateId]` edit workout
- `/programs` splits/programs
- `/programs/[programId]` edit program
- `/progress` progress analytics
- `/bodyweight` bodyweight history
- `/settings` preferences

Route naming may change if there is a clear architectural benefit, but preserve the concepts.

---

## 41. UI Components

Prefer reusable domain components.

Likely components:

- `ExercisePicker`
- `ExerciseSearch`
- `ExerciseCard`
- `ActiveExerciseCard`
- `SetRow`
- `PreviousPerformance`
- `PerformanceBadge`
- `RestTimer`
- `WorkoutTimer`
- `SupersetGroup`
- `WorkoutTemplateCard`
- `SessionCard`
- `ProgressRangeSelector`
- `ExerciseTrendChart`
- `BodyweightChart`
- `PRBadge`
- `WorkoutSummary`

Do not create abstract component systems before real duplication exists.

---

## 42. Exercise Picker UX

The picker must be quick even with hundreds or thousands of records.

Required:

- search by exercise name
- filter by primary muscle
- filter by equipment
- recent exercises
- favorites may be added if trivial
- custom exercise option

Search should be tolerant of simple naming differences.

Examples:

- `incline db`
- `incline dumbbell`
- `lat raise`
- `pulldown`

A basic normalized name search is sufficient for V1.

Do not require semantic AI search.

---

## 43. Performance Calculation Versioning

Progression logic will evolve.

Store `analysis_version` on calculated metrics.

When algorithm behavior materially changes:

- increment the version
- provide a migration/recalculation script where sensible
- preserve raw historical sets
- never alter raw historical workout facts to fit a new algorithm

Raw sets are the truth.

Derived metrics can be recalculated.

---

## 44. Date and Time Handling

Store timestamps in UTC.

Render them in the user's local timezone.

Workout duration should derive from timestamps.

Do not rely on browser timer ticks as the canonical duration.

---

## 45. Error Handling

Every important screen needs:

- loading state
- empty state
- recoverable error state

During an active workout:

- avoid losing input on transient network errors
- queue/retry saves when practical
- visibly indicate unsynced data if necessary
- never silently discard completed sets

---

## 46. Accessibility

Use:

- semantic HTML
- visible focus states
- sufficient contrast
- large touch targets
- labels for inputs
- keyboard operability on desktop
- reduced-motion respect

Timers and completion status should not rely on color alone.

---

## 47. Performance

The app should feel instant.

Targets:

- dashboard data queries remain compact
- active workout interaction should not wait on expensive analytics
- calculate lightweight current-session metrics locally where helpful
- perform full completion analysis server-side/domain-side after finish
- paginate or virtualize long histories only when needed
- index exercise search appropriately

Do not prematurely optimize, but do not build obvious N+1 query patterns.

---

## 48. Testing Requirements

Use automated tests for domain logic.

### Mandatory unit tests

- volume calculation
- e1RM calculation
- dumbbell load multiplier behavior
- assisted exercise comparison
- PR detection
- rep PR detection
- double progression
- next-load suggestion
- recovering state
- stable state
- decline state
- decline-trend threshold
- 90-day recent peak
- all-time peak
- cut-mode relative strength
- cut-mode continued progression
- unequal-set comparison
- warm-up exclusion

### Integration tests

- create empty workout
- add exercise
- log set
- edit set
- complete set
- complete workout
- session persists
- historical session remains unchanged after template edit
- previous performance retrieval
- RLS ownership boundaries

### End-to-end tests

At minimum cover:

1. sign in
2. start empty workout
3. add exercise
4. log three sets
5. rest timer interaction
6. finish workout
7. view summary
8. start same exercise later
9. see previous performance

---

## 49. Quality Gates

Before considering a roadmap phase complete, run the relevant available commands for:

- formatting
- lint
- TypeScript type check
- unit tests
- integration tests
- production build

Fix errors instead of suppressing them.

Do not add broad ESLint/TypeScript disables to make checks pass.

Do not use `any` without a real justification.

---

## 50. Security Rules

- never commit secrets
- create `.env.example`
- use server-only environment variables where required
- never expose Supabase service-role credentials to client bundles
- use RLS
- validate user input
- validate URL/search parameters
- sanitize or safely render user notes
- do not trust client ownership IDs
- use database constraints in addition to UI validation

This is fitness software, not a medical device.

Do not claim to diagnose conditions or injuries.

---

## 51. Source-of-Truth Rules

### Raw Training Data

The following are authoritative historical facts:

- session timestamps
- exercise identity
- set type
- load
- reps
- RIR/RPE if entered
- notes

### Derived Data

The following may be recalculated:

- volume
- e1RM
- trend
- performance state
- PR flags
- next target
- summaries

Never rewrite raw sets merely because the calculation engine changes.

---

## 52. Product Copy Style

Use concise, factual, motivating copy.

Good:

> +2 reps at 80 kg versus last session.

Good:

> Back up 5 kg from your previous workout. Your 90-day best is 90 kg.

Good:

> Absolute strength held while bodyweight dropped 2.1 kg.

Bad:

> You crushed it, beast! 🔥🔥🔥

Bad:

> Your muscles are adapting perfectly.

Bad:

> You are losing strength.

Avoid fake certainty.

Do not shame missed workouts or weaker sessions.

---

## 53. Example Progression Scenarios

### Scenario A — More reps

Previous:

- 80 × 10
- 80 × 9
- 80 × 8

Today:

- 80 × 10
- 80 × 10
- 80 × 9

Result:

- improved
- +2 total reps
- no load PR
- next target: same load, add at least 1 rep

### Scenario B — Load increase

Previous:

- 80 × 12
- 80 × 12
- 80 × 12

Today:

- 82.5 × 9
- 82.5 × 9
- 82.5 × 8

Result:

- valid progression
- heavier load
- do not call it a regression because reps reset downward

### Scenario C — Temporary drop

Three weeks ago:

- 90 × 7

Previous:

- 85 × 8

Today:

- 80 × 8

Result:

- below previous
- 10 kg below recent peak
- one session does not establish a declining trend

### Scenario D — Recovery

Recent peak:

- 90 × 7

Previous:

- 80 × 8

Today:

- 85 × 8

Result:

- recovering
- +5 kg versus previous
- 5 kg below recent peak

### Scenario E — Cut, same strength

Bodyweight:

- previously 84 kg
- now 80 kg

Best e1RM:

- previously 100 kg
- now 100 kg

Result:

- absolute strength stable
- relative strength improved

### Scenario F — Cut, stronger

Bodyweight:

- previously 84 kg
- now 80 kg

Performance:

- previously 80 × 10
- now 82.5 × 10

Result:

- improved absolute strength
- improved relative strength
- continue progression normally

---

## 54. Implementation Roadmap

Claude Code should work through these phases in order unless the repository already contains completed work.

### Phase 1 — Foundation

- inspect repository
- initialize/configure Next.js if needed
- strict TypeScript
- Tailwind
- environment configuration
- Supabase client/server setup
- auth skeleton
- base mobile layout
- theme
- test setup
- `.env.example`

Acceptance:

- app builds
- lint/typecheck/tests run
- auth shell exists
- no secrets committed

### Phase 2 — Database and RLS

- implement migrations
- profiles
- exercises
- templates
- programs
- sessions
- session exercises
- sets
- bodyweight
- metrics
- PRs
- targets
- indexes
- RLS

Acceptance:

- schema applies cleanly
- user ownership is enforced
- migration is repeatable

### Phase 3 — Exercise Library

- create seed/import script
- import 800+ open exercises
- map tracking modes sensibly
- exercise search
- muscle/equipment filters
- custom exercise creation

Acceptance:

- exercise picker is fast
- runtime does not depend on GitHub
- custom exercise works

### Phase 4 — Templates and Splits

- workout template CRUD
- exercise ordering
- target sets/reps
- rest settings
- supersets
- program/split CRUD

Acceptance:

- user can build Push/Pull/Legs or any custom split
- template editing does not touch historical data

### Phase 5 — Active Workout

- Start Empty Workout
- start from template
- add/remove/reorder exercises
- set rows
- set types
- notes
- superset UI
- workout timer
- rest timer
- previous performance display
- persistence/recovery

Acceptance:

- usable from a phone in the gym
- refresh does not lose the session
- set logging is fast

### Phase 6 — History and Metrics

- workout history
- exercise history
- completion metrics
- e1RM
- volume
- previous/recent/all-time queries

Acceptance:

- user can inspect any previous session
- exercise page clearly shows past performance

### Phase 7 — Progressive Overload Engine

- deterministic comparison engine
- double progression
- PRs
- recovering state
- decline logic
- next targets
- unequal-set handling
- analysis versioning

Acceptance:

- all mandatory progression tests pass
- results match scenarios in this file

### Phase 8 — Cut-Aware Progression

- training phase setting
- bodyweight logging
- relative strength
- cut-aware copy
- no automatic freeze on progression

Acceptance:

- losing bodyweight does not prevent earned load increases
- stable absolute strength can be recognized positively

### Phase 9 — Dashboard and Completion Summary

- 7D/30D/90D/All filters
- recent sessions
- trend labels
- PR highlights
- completion results

Acceptance:

- dashboard is useful without clutter
- completion page clearly explains what changed

### Phase 10 — Polish

- PWA behavior where practical
- mobile ergonomics
- accessibility
- offline/transient-network recovery
- E2E testing
- query tuning
- empty/loading/error states

Acceptance:

- production build succeeds
- core E2E flow passes
- active workout is stable enough for daily use

---

## 55. Claude Code Working Rules

Claude Code should behave autonomously.

### Before coding

1. read this entire file
2. inspect existing code
3. determine which roadmap phase is active
4. avoid redoing completed work
5. inspect existing tests and migrations

### During implementation

- make reasonable technical decisions without asking about trivial choices
- prefer simple maintainable solutions
- do not expand product scope
- keep changes cohesive
- add tests with domain logic
- update this file when material decisions change
- do not create duplicate planning documents

### If external credentials are missing

Do not stop the whole project.

Instead:

- create correct environment placeholders
- implement the code paths
- build migrations
- build deterministic tests
- use mocks/test doubles only in tests
- document the blocked runtime step in the `Current Project State` section below
- continue all work that does not require the credential

Do not hard-code fake production credentials.

### If uncertain between architectures

Choose:

1. simpler
2. more testable
3. more maintainable
4. less infrastructure
5. more consistent with this file

### Do not

- rewrite the stack without a clear necessity
- add speculative features
- generate huge abstractions
- create generic SaaS dashboards
- use AI to replace deterministic progression
- delete historical data because a template changed
- make workout completion dependent on AI
- make exercise search dependent on a third-party API at runtime

---

## 56. Current Project State

Claude Code must maintain this section as work progresses.

### Status

`Phase 1 complete. Phase 2 migrations applied and verified live. Phase 3 exercise library seeded live (876 exercises). Phase 7 progression engine complete and wired into workout completion, including real rep-range-aware double progression when a session came from a template. Phase 5 has a working minimal vertical slice (start/log/finish an empty workout or a saved template/program day, real PR/performance analysis, a summary screen, previous-performance/next-target/template-range/superset-label guidance shown while actively logging). Phase 6 has a first real pass: dashboard stats, a history-only month calendar, a full workout history list, a per-exercise progress screen with an e1RM chart and trend label, and bodyweight logging with 7D avg/30D/90D trend. Phase 4 now covers templates (create/edit/start/archive, exercise reordering, supersets) and programs/splits (group templates into a rotation, e.g. Push/Pull/Legs, plus a one-tap starter PPL program). Phase 8-10 not started.`

### Completed

- **Phase 1 — Foundation**: Next.js App Router + React + strict TypeScript, Tailwind v4, ESLint, Prettier (`prettier-plugin-tailwindcss`), Vitest (`pool: "threads"` — the default forks pool hangs on this Windows host). `npm run lint|typecheck|test|build` all pass.
  - Supabase browser/server clients (`src/lib/supabase/client.ts`, `server.ts`), session-refresh middleware (`src/lib/supabase/middleware.ts`, `middleware.ts`) redirecting unauthenticated requests to `/login`.
  - Magic-link auth shell: `/login`, `/auth/callback`, `/auth/signout`.
  - Dark-mode-first theme: CSS variables in `globals.css`, flash-free inline bootstrap script (`src/lib/theme.ts`), `ThemeToggle` component using `useSyncExternalStore`.
  - `.env.example` documents the three required variables. The user has a real `.env` with a live Supabase project's credentials (not committed; `.env*` gitignored except the example). **Note**: a stray duplicate `.env'.txt` also exists in the repo root with the same content — harmless (gitignored, same `.env*` pattern) but worth deleting manually since it's almost certainly a copy/paste accident.
  - `src/lib/supabase/database.types.ts` is **hand-written to match the live schema exactly**, not CLI-generated — `supabase gen types typescript` requires Docker/Podman even with `--db-url`, and none is available on this machine. Needed a non-obvious fix to work with `@supabase/supabase-js` 2.112.4's stricter generic constraints: every table needs a `Relationships: []` field (`GenericTable` shape from `@supabase/postgrest-js`), and the empty `Views`/`Functions`/`Enums`/`CompositeTypes` sections must be typed as `{ [_ in never]: never }`, not `Record<string, never>` — otherwise every `.from(table)` call silently resolves to `never` instead of erroring loudly. Regenerate for real once Docker is available, and diff against this by hand in the meantime whenever a migration changes the schema.
- **Phase 2 — Database and RLS: migrations applied and verified live.** `supabase/migrations/20260830000001-8*.sql` (extensions/helpers, profiles, exercises, workout_templates, programs, workout_sessions/session_exercises/sets, bodyweight_entries, metrics/PRs/targets) plus two fix-forward migrations discovered by actually running against the live DB (never edit an already-applied migration — always add a new one):
  - `20260830000009_fix_exercises_unique_constraint.sql` — the original `(source, source_key)` dedupe index was a _partial_ unique index (`where source is not null...`), which Postgres cannot use as an `ON CONFLICT` target without repeating the exact predicate. Replaced with a plain unique constraint (NULLs still never collide, so custom exercises are unaffected).
  - `20260830000010_backfill_missing_profiles.sql` — the user's auth account was created (via magic-link sign-in) before these migrations existed, so the `on_auth_user_created` trigger never fired for them. This backfills any `auth.users` row lacking a `profiles` row. The trigger itself now handles all new signups correctly.
  - Applied via `supabase db push --db-url postgresql://postgres:<password>@db.pwimjzxuciqzcahayuxm.supabase.co:5432/postgres` (the user pasted the DB password once, ad hoc, when asked — it is not stored anywhere in the repo; get a fresh one from the user or a proper `SUPABASE_ACCESS_TOKEN`/CI secret for future pushes rather than assuming it's saved anywhere).
  - `supabase db push` needs no Docker (unlike `db reset`/`gen types`), so it's the practical path forward on this machine for every future migration.
- **Phase 3 — Exercise Library: seeded live.** `src/lib/import/free-exercise-db.ts` (mapping, documented heuristics for `tracking_mode`/dumbbell `load_multiplier`) + `scripts/import-exercises.ts` (upsert by `(source, source_key)`, service-role key). `npm run db:seed-exercises` — note the script needs `--env-file=.env` (already wired into the npm script) since a standalone `tsx` script doesn't auto-load `.env` the way Next.js does. Ran twice to confirm idempotency; 876 exercises upserted both times with no duplicates. Exercise picker UI exists only as the minimal inline search built for Phase 5 below — no dedicated `/exercises` browse/filter screen yet.
- **Phase 7 — Progressive Overload Engine**: `src/lib/domain/{types,metrics,prs,comparison,progression}.ts` — e1RM (Epley, confidence-graded past 12/15 reps), volume with load multiplier, warm-up/drop-set filtering, 6 PR types, assisted-exercise inverse comparison, unequal-set comparison, performance-state classification (new/pr/improved/recovering/stable/declined/insufficient_data), decline-trend threshold, 90-day/all-time peaks, double progression + next-target suggestion (cut-mode never blocks earned progression). All mandatory unit-test areas from section 48 covered; test cases include the exact scenarios from section 53. Now wired into workout completion (below) — no longer dormant.
- **Phase 5 — Active Workout (minimal slice, pulled forward to fix a live bug)**: the user hit a 404 on "Start Empty Workout" (it was a dead placeholder link), then finished a real test workout (2 exercises, 2 sets each) and had no way to see it afterward. Built just enough for the full real loop:
  - `src/app/workout/actions.ts` — Server Actions: `startEmptyWorkout`, `addExerciseToSession`, `addSet`, `updateSet`, `toggleSetComplete`, `removeSet`, `removeSessionExercise`, `finishWorkout`, `discardWorkout`.
  - `src/app/workout/[sessionId]/page.tsx` — active workout screen: exercise cards, add-exercise search (`src/components/exercise/exercise-search-picker.tsx` — a generic picker taking an `onAdd` callback, shared with the template editor below; the original workout-only `add-exercise-search.tsx` was deleted in favor of this), set rows (`set-row.tsx`), a timestamp-based `WorkoutTimer`.
  - **`finishWorkout` now runs real completion analysis** via `src/lib/data/complete-workout.ts` (orchestration) + `src/lib/data/exercise-history.ts` (data layer: prior-session e1RM history, previous comparable sets, prior PR bests built from the `personal_records` log, latest-bodyweight freshness check) calling straight into the Phase 7 domain functions. **Now uses the session exercise's actual rep-range snapshot** (populated when the session came from a template) for real double-progression Rule A/B instead of always taking the "no rep range" branch. Writes `exercise_session_metrics`, `personal_records`, and a `progression_targets` row per exercise, then redirects to `src/app/workout/[sessionId]/summary/page.tsx`, which re-reads all of that and renders per-exercise performance-state badges (`src/components/workout/performance-badge.tsx`), PR badges, and previous/90-day-best context.
  - Dashboard (`src/app/page.tsx`) now lists the 5 most recent completed/discarded sessions, linking into their summaries — finished workouts are actually visible again.
  - **Fixed a real bug found via this testing round, not hypothetical**: `middleware.ts`'s matcher regex (`.../((?!...|.*\.(?:svg|png|...)$).*)`) silently failed to match any path 3+ segments deep — e.g. `/workout/[id]/summary` — because of how the `$`-anchored image-extension alternative interacted with Next 16.3.3's matcher compilation. Middleware never ran on those routes at all, meaning the login-required check was **silently bypassed** for every nested route past 2 segments. Fixed by simplifying to Next's own plain documented matcher (`/((?!_next/static|_next/image|favicon.ico|manifest.json).*)`), verified with curl that `/`, `/workout/[id]`, and `/workout/[id]/summary` all now correctly redirect unauthenticated requests to `/login`. **Any future route added under 3+ path segments should be spot-checked unauthenticated** until this is covered by an automated test (none exists yet — worth adding an integration test for middleware routing rather than relying on manual curl checks again).
  - **Prefill from previous performance (this turn)**: `src/lib/domain/prefill.ts`'s tested `pickPrefillSet(previousSets, index)` — matches by set position, reusing the last known set for any extra sets beyond what was done last time. Wired into both `addSet` (tapping "+ Add set" mid-workout) and `startWorkoutFromTemplate` (the sets pre-created when starting from a template), so weight/reps show up prefilled and the user overwrites rather than starting blank, per section 15.
  - **Notes (this turn)**: `updateSessionNotes` and `updateSessionExerciseNotes` — a session-level notes field in the active-workout header and a per-exercise notes field on each `ExerciseCard`, both auto-saving on blur. Both are shown back on the completion summary page. Template-exercise notes (a separate `notes` column on `workout_template_exercises`) are still not exposed in the template editor UI.
  - Still explicitly missing vs. the full section 15/16/17/18/36 spec: no rest timer, no set types beyond the DB default (`working`), no optimistic/instant-save UX (each field saves via a plain Server Action round-trip on blur, not truly gym-fast), no "edit a completed session" UI. Supersets now _display_ correctly (A1/A2 labels, inherited from a template — see Phase 4) but there's no way to create/break a superset from inside an active ad-hoc workout, only from the template editor beforehand. Treat this as a functional placeholder, not a finished Phase 5.
- **Phase 6 — History and Metrics (first real pass)**: the user asked to see previous workouts, a history view, a calendar grouped by day/week, and per-exercise progress dashboards, plus guidance while logging/reviewing. Built:
  - `src/lib/data/dashboard.ts` — `fetchAllSessions`, `fetchDashboardStats` (workouts this week, `src/lib/domain/streak.ts`'s tested `calculateCurrentStreak`, latest bodyweight, 30-day PR count, per-exercise state tally from each exercise's latest `exercise_session_metrics` row), `fetchSessionsInRange` for the calendar.
  - `src/components/dashboard/month-calendar.tsx` — a **history** calendar (what you've done, not a scheduler — CLAUDE.md section 14 keeps V1 away from enforced calendar scheduling), current month only, no navigation yet. Deliberately a Client Component so day-bucketing happens in the visitor's local timezone (section 44) rather than the server's.
  - `src/app/history/page.tsx` — every completed/discarded session, grouped by month, linking to each summary.
  - `src/lib/data/exercise-progress.ts` + `src/app/exercises/page.tsx` + `src/app/exercises/[exerciseId]/page.tsx` — every exercise the user has logged, and a per-exercise detail screen: latest/90-day/all-time e1RM, a trend label (now actually calling the previously-dormant `analyzeTrend`), an e1RM-over-time chart (`src/components/exercise/e1rm-chart.tsx`, Recharts — newly added dependency, per section 7's preferred list), and full chronological history with PR markers.
  - **"Guidance while logging"**: `fetchQuickPreviousContext` (in `exercise-history.ts`) now feeds the active-workout `ExerciseCard` a "Previous: 80×8, 75×8" line and the most recent `progression_targets.reason_text` as a "Target: …" line, both visible while adding sets — not just after finishing.
  - Dashboard (`src/app/page.tsx`) now shows the stats grid, exercise-state summary, calendar, and links to `/history` and `/exercises` in addition to the existing recent-sessions list.
  - Still missing vs. spec: no 7D/30D/All time-range filter UI (only "this month" for the calendar and "all-time" for history/exercise views), no calendar month navigation, `isDecliningTrend`'s 2-of-3/2-consecutive escalation logic exists and is tested but nothing in the UI surfaces "declining trend" language yet (only the single-session `declined` badge and the separate `analyzeTrend` label).
  - **Bodyweight logging (this turn, closes the gap noted above)**: `src/app/bodyweight/actions.ts` (`logBodyweight`, `deleteBodyweightEntry`) + `src/app/bodyweight/page.tsx` — logs weight in the user's `profiles.preferred_weight_unit` (converted to kg for storage via the new `src/lib/domain/units.ts`, tested), shows latest/7-day-avg/30-day-trend stat tiles, a 90-day trend line, a chart (`src/components/bodyweight/bodyweight-chart.tsx`), and full entry history with delete. Linked from the dashboard. This is what section 29's cut-mode relative-strength logic and `isBodyweightFresh` were already built to consume — they had no data source until now.
- **Phase 4 — Workout Templates and Programs/Splits**: the user asked for exercise ordering, supersets, and grouping templates into a Push/Pull/Legs-style rotation.
  - `src/app/templates/actions.ts` — Server Actions: `createTemplate`, `renameTemplate`, `archiveTemplate` (soft delete, per section 38 — hard delete was never implemented), `addExerciseToTemplate` (defaults new entries to 3 sets × 8–12 reps, editable immediately), `updateTemplateExercise`, `removeTemplateExercise`, `startWorkoutFromTemplate`, plus (this turn) `moveTemplateExercise` (swaps `sort_order` with the adjacent row — up/down buttons, not drag-and-drop), `groupWithPrevious`/`ungroupSuperset` (assigns/clears a shared `superset_group_id`, generating a fresh UUID with `crypto.randomUUID()` when grouping with a not-yet-grouped exercise).
  - `startWorkoutFromTemplate` snapshots each template exercise's targets **and now its `superset_group_id`** into the session exercise (so later template edits never rewrite this session's history, per section 13), and pre-creates the right number of empty `sets` rows per exercise.
  - `src/app/templates/page.tsx` (list + create + one-tap start) and `src/app/templates/[templateId]/page.tsx` (rename, add/remove exercises via the shared `ExerciseSearchPicker`, edit target sets/rep range/rest inline, reorder and superset-group via `src/components/templates/template-exercise-row.tsx`). A1/A2-style superset labels are computed page-side (group letters assigned in `sort_order` order, per-group counters) and rendered as a badge on both the template row and the active-workout `ExerciseCard` — the same computation runs in both `templates/[templateId]/page.tsx` and `workout/[sessionId]/page.tsx`; if a third place needs it, factor it into a shared helper instead of copying again.
  - **Programs/splits (new)**: `src/app/programs/actions.ts` (`createProgram`, `renameProgram`, `archiveProgram`, `setProgramActive` — enforces only one active program at a time by clearing the others, `addTemplateToProgram`, `removeProgramWorkout`, `moveProgramWorkout`) + `src/app/programs/page.tsx` (list, create) + `src/app/programs/[programId]/page.tsx` (rename, reorder days, add/remove templates from a picker of the user's other templates, start any day directly via the same `startWorkoutFromTemplate`). Linked from the dashboard and from `/templates`.
  - **Starter templates (new)**: `src/app/programs/starter.ts`'s `createStarterPushPullLegs` — one button on `/programs` creates a full Push/Pull/Legs program (3 templates, ~5 exercises each with sensible default sets/rep ranges) by fuzzy-matching exercise names (`ilike`) against the seeded library; unmatched exercise lines are silently skipped rather than failing the whole thing, since exact free-exercise-db naming wasn't verified ahead of time. Fully editable afterward.
  - Dashboard shows a "Saved Workouts" quick-start row (up to 4 templates) and links to `/programs`, per section 34.
  - Still not built: RIR range/default-load/preferred-increment editing in the template UI (schema supports them; only sets/rep-range/rest are exposed), weekday hints for program days (`program_workouts.weekday_hint` column exists, unused).
  - **Noted but deliberately not built**: the user mentioned a future idea of reviewing custom exercises/workouts in aggregate across users and promoting good ones into the shared library. That's a multi-user/admin capability explicitly out of scope for this personal V1 (section 2: "must not become a trainer SaaS... enterprise product"). Worth remembering if the product ever grows beyond single-user, but no code or schema changes were made for it.
- **Bug fix (this turn) — Bodyweight page crashed on load**: `BodyweightChart` was a Client Component receiving a plain closure (`toDisplayValue`) as a prop from the Server Component page — functions can't cross that boundary except Server Actions (`"use server"`), so every render threw. Fixed by passing the primitive `unit: "kg" | "lb"` instead and doing the kg↔lb conversion (`kgToLb` from `src/lib/domain/units.ts`) inside the client component itself. **If any other chart/client component ever needs a server-computed value, pass the data, not a function that computes it** — this class of bug will recur otherwise.
- **Repo hygiene discovery (this turn) — a sibling project lives inside this folder.** `Fitness/VisualPT/` is a separate app ("Movement Coach," a camera-based movement/rep tracker) with its own git repository, already correctly excluded from Fitness's own git via `.gitignore` (with an explanatory comment). It was **not** excluded from Prettier, so a routine `npm run format` in Fitness reformatted `VisualPT/CLAUDE.md`'s whitespace/markdown styling (content unchanged, and nothing was lost since nothing in VisualPT is committed yet — but this should not have happened). Added `.prettierignore` (`/VisualPT/`) to stop it recurring. **Do not run formatters/linters with broad globs against the repo root without checking for sibling projects first** — `ls` the root before assuming `.` only contains this project.
- **Process safety note (this turn)**: the user runs their own `next dev` server for this project directly (observed on port 3001, PID varies) while working with Claude Code concurrently. Before starting a dev server for smoke-testing, check `netstat`/`tasklist` first, and never blind-kill whatever is listening on a port — a previous port-3000 cleanup step in this session could have hit the wrong process if the user's server had been on that port instead. Prefer read-only verification (`curl`, log tails) over starting a competing server when one may already be running, and never run `next build` while a `next dev` server is live against the same `.next` directory (they can corrupt each other's build cache).

### In Progress

- Nothing actively in-flight; the next session should pick a phase below.

### Next

1. Add a dedicated integration/E2E test (or at least a scripted curl check) that hits every nested route unauthenticated and asserts a redirect — this class of bug (middleware silently not matching) has no test coverage today and could regress silently again.
2. Round out Phase 4: RIR range/default-load/preferred-increment fields in the template UI, weekday hints for program days, template-exercise notes in the editor UI.
3. Round out Phase 5: rest timer, set types beyond `working`, optimistic UI.
4. Round out Phase 6/9: 7D/30D/90D/All range filters, calendar month navigation, surface `isDecliningTrend` in the UI (not just `analyzeTrend`), volume/total-reps chart alternates alongside e1RM.
5. Regenerate `database.types.ts` for real via `supabase gen types typescript` once Docker/Podman is available, and diff against the hand-written version above.
6. Delete the stray `.env'.txt` duplicate in the repo root (ask the user first if unsure — it was not created by design).
7. Keep this section current after each phase.

### Known External Blockers

- No Docker/Podman on this machine: `supabase start` (local stack) and `supabase gen types typescript` (even with `--db-url`) both require it. `supabase db push` does not, and is how all schema changes have been applied so far — keep using that path until Docker is available.
- The DB password used for `db push` was pasted once by the user directly in chat and is not stored in any file. A future session will need it again (or a `SUPABASE_ACCESS_TOKEN` for `supabase link`) to push further schema changes.
- **This Supabase project is no longer exclusive to this app.** A sibling project, Movement Coach (`VisualPT/`, one directory up — own repo, own `CLAUDE.md`, gitignored from here), was deliberately set up to share this same Supabase project/database/auth (see its `CLAUDE.md` section 3), adding its own tables (`form_videos`, `form_analyses`, `rep_analyses`, `form_findings`, `ai_reviews`, `exercise_analysis_profiles`, `user_video_settings`) plus a private Storage bucket. It references this app's `exercises`, `workout_sessions`, `session_exercises`, and `sets` tables by foreign key. Consequences for work here: never run `supabase db reset` against the live project (it would drop Movement Coach's tables too, not just this app's); `supabase db push` from this directory only sees this app's own migration history and won't know about Movement Coach's, which is expected and fine — it applies its own migrations via a direct SQL connection instead, not `db push` (see its own `CLAUDE.md` for why). Do not rename or drop columns on `exercises`/`workout_sessions`/`session_exercises`/`sets` without checking whether Movement Coach's foreign keys would break.

---

## 57. Evidence Basis

The product's training logic is intentionally conservative and evidence-informed rather than presented as medical or individualized clinical advice.

Relevant evidence available when this specification was written:

1. American College of Sports Medicine. Current 2026 resistance-training position stand / overview emphasizes consistent resistance training, goal-specific loading, sufficient training volume, and gradual progression.

2. American College of Sports Medicine historical progression guidance: when a trainee can exceed the desired repetition target at the current resistance, an increase in load is appropriate; historical guidance described increases broadly around 2–10% depending on exercise and muscle-group characteristics.

3. Murphy C, Koehler K. _Energy deficiency impairs resistance training gains in lean mass but not strength: A meta-analysis and meta-regression._ Scandinavian Journal of Medicine & Science in Sports. 2022. PMID: 34623696.

4. A 2025 systematic review/meta-analysis on resistance exercise during diet-induced weight loss found resistance exercise helped preserve fat-free mass and improve muscular strength compared with diet alone. PMID: 40909191.

5. Helms ER et al. _A systematic review of dietary protein during caloric restriction in resistance trained lean athletes._ 2014. PMID: 24092765. This supports the broader concept that preserving lean tissue during a cut requires attention to recovery/nutrition, though V1 deliberately does not prescribe a diet.

6. Reviews of autoregulated resistance training support using performance feedback, RPE/RIR, or similar approaches to account for day-to-day readiness rather than assuming performance is identical every session.

The application must not convert these population-level findings into medical claims about the user.

---

## 58. Definition of V1 Done

V1 is complete when the user can reliably do the following on a phone:

1. Sign in.
2. See a clean dashboard.
3. Tap **Start Empty Workout**.
4. Search a large local exercise library.
5. Add several exercises.
6. Create a superset.
7. Add/edit/remove sets.
8. Enter weights and reps quickly.
9. Mark sets complete.
10. Use automatic rest timing.
11. See the workout timer.
12. See what was performed last time.
13. See a recent 90-day best.
14. Finish the workout.
15. Receive a factual improvement/regression/PR summary.
16. See next-session progression targets.
17. Save the complete history.
18. Return days later and see that history automatically.
19. Build and save custom workout templates.
20. Build a training split/program.
21. Log bodyweight.
22. Enter Cut mode and still receive earned progression suggestions.
23. See absolute and relative strength context during weight loss.
24. Review 7-day, 30-day, 90-day, and all-time progress.
25. Recover an active workout after refresh/reopen.
26. Use the application without any LLM dependency.

The app should be simple enough to use every workout and intelligent enough that the user no longer needs to manually remember what happened last week or three weeks ago.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

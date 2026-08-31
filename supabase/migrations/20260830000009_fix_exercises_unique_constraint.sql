-- The partial unique index from 20260830000003 can't be used as an
-- `ON CONFLICT (source, source_key)` target (Postgres requires the conflict
-- target to match a constraint/index with no predicate, or the exact same
-- predicate repeated in the upsert). Replace it with a plain unique
-- constraint; NULLs are never considered equal under a standard unique
-- constraint, so custom exercises (source/source_key both null) still never
-- collide with each other.

drop index if exists exercises_source_key_uidx;

alter table exercises
  add constraint exercises_source_key_key unique (source, source_key);

/**
 * Repeatable seed/import script for the exercise library (CLAUDE.md
 * section 9, Phase 3). Fetches the yuhonas/free-exercise-db dataset, maps it
 * into the canonical `exercises` schema, and upserts by (source, source_key)
 * so it can be rerun safely without ever touching custom (user-owned) rows.
 *
 * Usage:
 *   npm run db:seed-exercises
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY (server-only, bypasses RLS) because
 * global exercise rows have no owner and RLS otherwise blocks writing them.
 */
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  mapFreeExerciseDbDataset,
  type ExerciseImportRow,
} from "../src/lib/import/free-exercise-db";
import type { Database } from "../src/lib/supabase/database.types";

const DATASET_URL =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

const BATCH_SIZE = 200;

async function fetchDataset(): Promise<unknown> {
  const response = await fetch(DATASET_URL);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch exercise dataset: ${response.status} ${response.statusText}`,
    );
  }
  return response.json();
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function upsertRows(
  supabase: ReturnType<typeof createClient<Database>>,
  rows: ExerciseImportRow[],
) {
  let upserted = 0;
  for (const batch of chunk(rows, BATCH_SIZE)) {
    const { error, count } = await supabase
      .from("exercises")
      .upsert(batch, { onConflict: "source,source_key", count: "exact" });

    if (error) {
      throw new Error(`Upsert failed: ${error.message}`);
    }
    upserted += count ?? batch.length;
  }
  return upserted;
}

async function main() {
  const env = envSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  console.log(`Fetching dataset from ${DATASET_URL} ...`);
  const raw = await fetchDataset();

  console.log("Validating and mapping records ...");
  const rows = mapFreeExerciseDbDataset(raw);
  console.log(`Mapped ${rows.length} exercises.`);

  const supabase = createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );

  console.log("Upserting into Supabase (source + source_key dedupe key) ...");
  const upserted = await upsertRows(supabase, rows);
  console.log(`Done. Upserted ${upserted} exercises.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

interface ExerciseResult {
  id: string;
  name: string;
  primary_muscle: string | null;
  equipment: string | null;
}

const RESULT_LIMIT = 20;

/** Search-and-add exercise picker (CLAUDE.md section 42). Shared between the
 * active workout screen and workout template editing. */
export function ExerciseSearchPicker({
  onAdd,
  placeholder = "Search exercises (e.g. incline db, lat raise)",
}: {
  onAdd: (exerciseId: string) => Promise<void>;
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function handleSearch(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      setResults([]);
      return;
    }

    setSearching(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("exercises")
      .select("id, name, primary_muscle, equipment")
      .ilike("name", `%${trimmed}%`)
      .order("name")
      .limit(RESULT_LIMIT);
    setSearching(false);

    if (!error) setResults(data ?? []);
  }

  function handleAdd(exerciseId: string) {
    startTransition(async () => {
      await onAdd(exerciseId);
      setResults([]);
      setQuery("");
    });
  }

  return (
    <div className="border-border bg-surface rounded-xl border p-3">
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="border-border bg-background focus-visible:ring-accent min-h-11 flex-1 rounded-lg border px-3 text-base outline-none focus-visible:ring-2"
        />
        <button
          type="submit"
          disabled={searching}
          className="border-border min-h-11 rounded-lg border px-4 text-sm font-medium disabled:opacity-60"
        >
          {searching ? "…" : "Search"}
        </button>
      </form>

      {results.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1">
          {results.map((exercise) => (
            <li key={exercise.id}>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleAdd(exercise.id)}
                className="hover:bg-surface-raised flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-sm disabled:opacity-60"
              >
                <span>{exercise.name}</span>
                <span className="text-muted">
                  {[exercise.primary_muscle, exercise.equipment]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

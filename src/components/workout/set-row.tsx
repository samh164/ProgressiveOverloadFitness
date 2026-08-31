"use client";

import { useState, useTransition } from "react";
import { removeSet, toggleSetComplete, updateSet } from "@/app/workout/actions";

export interface SetRowData {
  id: string;
  sortOrder: number;
  weightKg: number | null;
  reps: number | null;
  isCompleted: boolean;
}

export function SetRow({
  sessionId,
  set,
}: {
  sessionId: string;
  set: SetRowData;
}) {
  const [weight, setWeight] = useState(set.weightKg?.toString() ?? "");
  const [reps, setReps] = useState(set.reps?.toString() ?? "");
  const [isPending, startTransition] = useTransition();

  function save() {
    startTransition(() =>
      updateSet(sessionId, set.id, {
        weightKg: weight.trim() === "" ? null : Number(weight),
        reps: reps.trim() === "" ? null : Number(reps),
      }),
    );
  }

  function toggleComplete() {
    startTransition(() =>
      toggleSetComplete(sessionId, set.id, !set.isCompleted),
    );
  }

  return (
    <div
      className={`flex items-center gap-2 rounded-lg p-1 ${
        set.isCompleted ? "bg-accent/10" : ""
      }`}
    >
      <span className="text-muted w-5 shrink-0 text-center text-sm">
        {set.sortOrder + 1}
      </span>

      <input
        type="number"
        inputMode="decimal"
        step="0.5"
        value={weight}
        onChange={(e) => setWeight(e.target.value)}
        onBlur={save}
        placeholder="kg"
        aria-label="Weight (kg)"
        className="border-border bg-background focus-visible:ring-accent min-h-11 w-20 rounded-lg border px-2 text-center text-base outline-none focus-visible:ring-2"
      />

      <span className="text-muted">×</span>

      <input
        type="number"
        inputMode="numeric"
        step="1"
        value={reps}
        onChange={(e) => setReps(e.target.value)}
        onBlur={save}
        placeholder="reps"
        aria-label="Reps"
        className="border-border bg-background focus-visible:ring-accent min-h-11 w-16 rounded-lg border px-2 text-center text-base outline-none focus-visible:ring-2"
      />

      <button
        type="button"
        onClick={toggleComplete}
        disabled={isPending}
        aria-pressed={set.isCompleted}
        aria-label={
          set.isCompleted ? "Mark set incomplete" : "Mark set complete"
        }
        className={`flex size-11 shrink-0 items-center justify-center rounded-lg border text-lg ${
          set.isCompleted
            ? "border-accent bg-accent text-accent-foreground"
            : "border-border"
        }`}
      >
        ✓
      </button>

      <button
        type="button"
        onClick={() => startTransition(() => removeSet(sessionId, set.id))}
        disabled={isPending}
        aria-label="Remove set"
        className="text-muted flex size-11 shrink-0 items-center justify-center rounded-lg"
      >
        ✕
      </button>
    </div>
  );
}

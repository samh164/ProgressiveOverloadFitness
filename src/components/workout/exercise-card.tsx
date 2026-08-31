"use client";

import { useTransition } from "react";
import {
  addSet,
  removeSessionExercise,
  updateSessionExerciseNotes,
} from "@/app/workout/actions";
import { SetRow, type SetRowData } from "@/components/workout/set-row";

export interface ExerciseCardData {
  sessionExerciseId: string;
  exerciseName: string;
  primaryMuscle: string | null;
  equipment: string | null;
  supersetLabel: string | null;
  exerciseNotes: string | null;
  previousLabel: string | null;
  templateRangeLabel: string | null;
  targetLabel: string | null;
  sets: SetRowData[];
}

export function ExerciseCard({
  sessionId,
  exercise,
}: {
  sessionId: string;
  exercise: ExerciseCardData;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <section className="border-border bg-surface rounded-xl border p-3">
      <header className="mb-2 flex items-start justify-between">
        <div className="flex items-center gap-2">
          {exercise.supersetLabel ? (
            <span className="bg-accent/15 text-accent rounded-md px-1.5 py-0.5 text-xs font-semibold">
              {exercise.supersetLabel}
            </span>
          ) : null}
          <div>
            <h2 className="font-semibold">{exercise.exerciseName}</h2>
            {exercise.primaryMuscle || exercise.equipment ? (
              <p className="text-muted text-xs">
                {[exercise.primaryMuscle, exercise.equipment]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(() =>
              removeSessionExercise(sessionId, exercise.sessionExerciseId),
            )
          }
          className="text-muted text-sm"
        >
          Remove
        </button>
      </header>

      {exercise.templateRangeLabel ||
      exercise.previousLabel ||
      exercise.targetLabel ? (
        <div className="bg-surface-raised mb-2 flex flex-col gap-0.5 rounded-lg px-2 py-1.5 text-xs">
          {exercise.templateRangeLabel ? (
            <p className="text-muted">Plan: {exercise.templateRangeLabel}</p>
          ) : null}
          {exercise.previousLabel ? (
            <p className="text-muted">{exercise.previousLabel}</p>
          ) : null}
          {exercise.targetLabel ? (
            <p className="text-accent">Target: {exercise.targetLabel}</p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-1">
        {exercise.sets.map((set) => (
          <SetRow key={set.id} sessionId={sessionId} set={set} />
        ))}
      </div>

      <form
        action={updateSessionExerciseNotes.bind(
          null,
          sessionId,
          exercise.sessionExerciseId,
        )}
        className="mt-2"
      >
        <textarea
          name="notes"
          defaultValue={exercise.exerciseNotes ?? ""}
          onBlur={(e) => e.currentTarget.form?.requestSubmit()}
          placeholder="Note (e.g. seat position, how it felt)"
          rows={1}
          className="border-border bg-background focus-visible:ring-accent min-h-9 w-full rounded-lg border px-2 py-1 text-xs outline-none focus-visible:ring-2"
        />
      </form>

      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(() => addSet(sessionId, exercise.sessionExerciseId))
        }
        className="border-border text-muted mt-2 min-h-11 w-full rounded-lg border border-dashed text-sm disabled:opacity-60"
      >
        + Add set
      </button>
    </section>
  );
}

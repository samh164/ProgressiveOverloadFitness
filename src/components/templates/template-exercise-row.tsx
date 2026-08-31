"use client";

import { useState, useTransition } from "react";
import {
  groupWithPrevious,
  moveTemplateExercise,
  removeTemplateExercise,
  ungroupSuperset,
  updateTemplateExercise,
} from "@/app/templates/actions";

export interface TemplateExerciseRowData {
  templateExerciseId: string;
  exerciseName: string;
  primaryMuscle: string | null;
  targetSets: number | null;
  repMin: number | null;
  repMax: number | null;
  restSeconds: number | null;
  supersetLabel: string | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canGroupWithPrevious: boolean;
}

function toInputValue(n: number | null): string {
  return n === null ? "" : String(n);
}

function toNullableInt(value: string): number | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : Number(trimmed);
}

export function TemplateExerciseRow({
  templateId,
  data,
}: {
  templateId: string;
  data: TemplateExerciseRowData;
}) {
  const [sets, setSets] = useState(toInputValue(data.targetSets));
  const [repMin, setRepMin] = useState(toInputValue(data.repMin));
  const [repMax, setRepMax] = useState(toInputValue(data.repMax));
  const [rest, setRest] = useState(toInputValue(data.restSeconds));
  const [isPending, startTransition] = useTransition();

  function save() {
    startTransition(() =>
      updateTemplateExercise(templateId, data.templateExerciseId, {
        targetSets: toNullableInt(sets),
        repMin: toNullableInt(repMin),
        repMax: toNullableInt(repMax),
        restSeconds: toNullableInt(rest),
      }),
    );
  }

  return (
    <div className="border-border bg-surface rounded-lg border p-3">
      <div className="mb-2 flex items-start justify-between">
        <div className="flex items-center gap-2">
          {data.supersetLabel ? (
            <span className="bg-accent/15 text-accent rounded-md px-1.5 py-0.5 text-xs font-semibold">
              {data.supersetLabel}
            </span>
          ) : null}
          <div>
            <p className="text-sm font-medium">{data.exerciseName}</p>
            {data.primaryMuscle ? (
              <p className="text-muted text-xs">{data.primaryMuscle}</p>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(() =>
              removeTemplateExercise(templateId, data.templateExerciseId),
            )
          }
          className="text-muted text-sm"
        >
          Remove
        </button>
      </div>

      <div className="mb-2 flex items-center gap-2 text-sm">
        <label className="text-muted flex flex-col items-center gap-0.5 text-xs">
          Sets
          <input
            type="number"
            inputMode="numeric"
            value={sets}
            onChange={(e) => setSets(e.target.value)}
            onBlur={save}
            className="border-border bg-background focus-visible:ring-accent min-h-9 w-14 rounded-lg border px-2 text-center text-base outline-none focus-visible:ring-2"
          />
        </label>
        <span className="text-muted mt-4">×</span>
        <label className="text-muted flex flex-col items-center gap-0.5 text-xs">
          Min reps
          <input
            type="number"
            inputMode="numeric"
            value={repMin}
            onChange={(e) => setRepMin(e.target.value)}
            onBlur={save}
            className="border-border bg-background focus-visible:ring-accent min-h-9 w-14 rounded-lg border px-2 text-center text-base outline-none focus-visible:ring-2"
          />
        </label>
        <span className="text-muted mt-4">–</span>
        <label className="text-muted flex flex-col items-center gap-0.5 text-xs">
          Max reps
          <input
            type="number"
            inputMode="numeric"
            value={repMax}
            onChange={(e) => setRepMax(e.target.value)}
            onBlur={save}
            className="border-border bg-background focus-visible:ring-accent min-h-9 w-14 rounded-lg border px-2 text-center text-base outline-none focus-visible:ring-2"
          />
        </label>
        <label className="text-muted ml-auto flex flex-col items-center gap-0.5 text-xs">
          Rest (s)
          <input
            type="number"
            inputMode="numeric"
            value={rest}
            onChange={(e) => setRest(e.target.value)}
            onBlur={save}
            className="border-border bg-background focus-visible:ring-accent min-h-9 w-16 rounded-lg border px-2 text-center text-base outline-none focus-visible:ring-2"
          />
        </label>
      </div>

      <div className="border-border flex items-center gap-2 border-t pt-2 text-xs">
        <button
          type="button"
          disabled={isPending || !data.canMoveUp}
          onClick={() =>
            startTransition(() =>
              moveTemplateExercise(templateId, data.templateExerciseId, "up"),
            )
          }
          className="border-border rounded-md border px-2 py-1 disabled:opacity-30"
        >
          ↑ Move up
        </button>
        <button
          type="button"
          disabled={isPending || !data.canMoveDown}
          onClick={() =>
            startTransition(() =>
              moveTemplateExercise(templateId, data.templateExerciseId, "down"),
            )
          }
          className="border-border rounded-md border px-2 py-1 disabled:opacity-30"
        >
          ↓ Move down
        </button>
        {data.supersetLabel ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(() =>
                ungroupSuperset(templateId, data.templateExerciseId),
              )
            }
            className="border-border ml-auto rounded-md border px-2 py-1 disabled:opacity-30"
          >
            Ungroup
          </button>
        ) : data.canGroupWithPrevious ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(() =>
                groupWithPrevious(templateId, data.templateExerciseId),
              )
            }
            className="border-border ml-auto rounded-md border px-2 py-1 disabled:opacity-30"
          >
            Superset with above
          </button>
        ) : null}
      </div>
    </div>
  );
}

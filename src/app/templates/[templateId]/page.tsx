import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  addExerciseToTemplate,
  archiveTemplate,
  renameTemplate,
} from "@/app/templates/actions";
import { ExerciseSearchPicker } from "@/components/exercise/exercise-search-picker";
import { TemplateExerciseRow } from "@/components/templates/template-exercise-row";

export const dynamic = "force-dynamic";

export default async function EditTemplatePage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: template } = await supabase
    .from("workout_templates")
    .select("id, name")
    .eq("id", templateId)
    .single();
  if (!template) notFound();

  const { data: templateExercises } = await supabase
    .from("workout_template_exercises")
    .select(
      "id, exercise_id, sort_order, target_sets, target_rep_min, target_rep_max, rest_seconds, superset_group_id",
    )
    .eq("template_id", templateId)
    .order("sort_order");

  const exerciseIds = [
    ...new Set((templateExercises ?? []).map((te) => te.exercise_id)),
  ];
  const { data: exercises } =
    exerciseIds.length > 0
      ? await supabase
          .from("exercises")
          .select("id, name, primary_muscle")
          .in("id", exerciseIds)
      : {
          data: [] as {
            id: string;
            name: string;
            primary_muscle: string | null;
          }[],
        };
  const exerciseById = new Map((exercises ?? []).map((e) => [e.id, e]));

  const supersetLabels = new Map<string, string>();
  const groupLetters = new Map<string, string>();
  const groupCounts = new Map<string, number>();
  let nextLetterCode = 65; // 'A'
  for (const te of templateExercises ?? []) {
    if (!te.superset_group_id) continue;
    let letter = groupLetters.get(te.superset_group_id);
    if (!letter) {
      letter = String.fromCharCode(nextLetterCode++);
      groupLetters.set(te.superset_group_id, letter);
    }
    const count = (groupCounts.get(te.superset_group_id) ?? 0) + 1;
    groupCounts.set(te.superset_group_id, count);
    supersetLabels.set(te.id, `${letter}${count}`);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <Link href="/templates" className="text-muted text-sm">
          Saved Workouts
        </Link>
        <form action={archiveTemplate.bind(null, templateId)}>
          <button type="submit" className="text-danger text-sm">
            Archive
          </button>
        </form>
      </header>

      <form
        action={renameTemplate.bind(null, templateId)}
        className="flex gap-2"
      >
        <input
          name="name"
          defaultValue={template.name}
          required
          className="border-border bg-background focus-visible:ring-accent min-h-11 flex-1 rounded-lg border px-3 text-lg font-semibold outline-none focus-visible:ring-2"
        />
        <button
          type="submit"
          className="border-border min-h-11 rounded-lg border px-4 text-sm font-medium"
        >
          Save
        </button>
      </form>

      <div className="flex flex-col gap-2">
        {(templateExercises ?? []).map((te, index) => {
          const exercise = exerciseById.get(te.exercise_id);
          return (
            <TemplateExerciseRow
              key={te.id}
              templateId={templateId}
              data={{
                templateExerciseId: te.id,
                exerciseName: exercise?.name ?? "Unknown exercise",
                primaryMuscle: exercise?.primary_muscle ?? null,
                targetSets: te.target_sets,
                repMin: te.target_rep_min,
                repMax: te.target_rep_max,
                restSeconds: te.rest_seconds,
                supersetLabel: supersetLabels.get(te.id) ?? null,
                canMoveUp: index > 0,
                canMoveDown: index < (templateExercises ?? []).length - 1,
                canGroupWithPrevious: index > 0,
              }}
            />
          );
        })}
      </div>

      <ExerciseSearchPicker
        onAdd={addExerciseToTemplate.bind(null, templateId)}
      />
    </main>
  );
}

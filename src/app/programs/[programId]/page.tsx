import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  addTemplateToProgram,
  archiveProgram,
  moveProgramWorkout,
  removeProgramWorkout,
  renameProgram,
  setProgramActive,
} from "@/app/programs/actions";
import { startWorkoutFromTemplate } from "@/app/templates/actions";

export const dynamic = "force-dynamic";

export default async function EditProgramPage({
  params,
}: {
  params: Promise<{ programId: string }>;
}) {
  const { programId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: program } = await supabase
    .from("programs")
    .select("id, name, is_active")
    .eq("id", programId)
    .single();
  if (!program) notFound();

  const { data: programWorkouts } = await supabase
    .from("program_workouts")
    .select("id, workout_template_id, sort_order")
    .eq("program_id", programId)
    .order("sort_order");

  const { data: allTemplates } = await supabase
    .from("workout_templates")
    .select("id, name")
    .eq("user_id", user.id)
    .eq("archived", false)
    .order("name");

  const templateById = new Map((allTemplates ?? []).map((t) => [t.id, t.name]));
  const usedTemplateIds = new Set(
    (programWorkouts ?? []).map((pw) => pw.workout_template_id),
  );
  const availableTemplates = (allTemplates ?? []).filter(
    (t) => !usedTemplateIds.has(t.id),
  );

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <Link href="/programs" className="text-muted text-sm">
          Programs
        </Link>
        <form action={archiveProgram.bind(null, programId)}>
          <button type="submit" className="text-danger text-sm">
            Archive
          </button>
        </form>
      </header>

      <form action={renameProgram.bind(null, programId)} className="flex gap-2">
        <input
          name="name"
          defaultValue={program.name}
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

      <form action={setProgramActive.bind(null, programId, !program.is_active)}>
        <button
          type="submit"
          className={`min-h-11 w-full rounded-lg border text-sm font-medium ${
            program.is_active
              ? "border-accent text-accent"
              : "border-border text-muted"
          }`}
        >
          {program.is_active ? "Active program" : "Make active"}
        </button>
      </form>

      <div className="flex flex-col gap-2">
        {(programWorkouts ?? []).map((pw, index) => (
          <div
            key={pw.id}
            className="border-border bg-surface flex items-center justify-between rounded-lg border px-3 py-2"
          >
            <div>
              <p className="text-sm font-medium">
                {templateById.get(pw.workout_template_id) ?? "Unknown template"}
              </p>
              <div className="mt-1 flex gap-1 text-xs">
                <form
                  action={moveProgramWorkout.bind(null, programId, pw.id, "up")}
                >
                  <button
                    type="submit"
                    disabled={index === 0}
                    className="border-border rounded-md border px-2 py-0.5 disabled:opacity-30"
                  >
                    ↑
                  </button>
                </form>
                <form
                  action={moveProgramWorkout.bind(
                    null,
                    programId,
                    pw.id,
                    "down",
                  )}
                >
                  <button
                    type="submit"
                    disabled={index === (programWorkouts ?? []).length - 1}
                    className="border-border rounded-md border px-2 py-0.5 disabled:opacity-30"
                  >
                    ↓
                  </button>
                </form>
                <form
                  action={removeProgramWorkout.bind(null, programId, pw.id)}
                >
                  <button type="submit" className="text-muted">
                    Remove
                  </button>
                </form>
              </div>
            </div>
            <form
              action={startWorkoutFromTemplate.bind(
                null,
                pw.workout_template_id,
              )}
            >
              <button
                type="submit"
                className="bg-accent text-accent-foreground min-h-9 rounded-lg px-3 text-xs font-semibold"
              >
                Start
              </button>
            </form>
          </div>
        ))}
      </div>

      {availableTemplates.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Add a saved workout</p>
          <div className="flex flex-wrap gap-2">
            {availableTemplates.map((t) => (
              <form
                key={t.id}
                action={addTemplateToProgram.bind(null, programId, t.id)}
              >
                <button
                  type="submit"
                  className="border-border bg-surface min-h-11 rounded-lg border px-3 text-sm"
                >
                  + {t.name}
                </button>
              </form>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-muted text-sm">
          {allTemplates && allTemplates.length > 0
            ? "All your saved workouts are already in this program."
            : "Create a saved workout first, then add it here."}{" "}
          <Link href="/templates" className="underline">
            Saved Workouts
          </Link>
        </p>
      )}
    </main>
  );
}

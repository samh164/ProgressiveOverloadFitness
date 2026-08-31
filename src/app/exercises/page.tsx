import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fetchLoggedExercises } from "@/lib/data/exercise-progress";
import { PerformanceBadge } from "@/components/workout/performance-badge";

export const dynamic = "force-dynamic";

export default async function ExercisesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const exercises = await fetchLoggedExercises(supabase, user.id);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Exercises</h1>
        <Link href="/" className="text-muted text-sm">
          Dashboard
        </Link>
      </header>

      {exercises.length === 0 ? (
        <p className="text-muted text-sm">
          Exercises you&apos;ve logged will show up here with your progress.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {exercises.map((e) => (
            <li key={e.exerciseId}>
              <Link
                href={`/exercises/${e.exerciseId}`}
                className="border-border bg-surface flex items-center justify-between rounded-lg border px-3 py-2"
              >
                <span className="text-sm font-medium">{e.exerciseName}</span>
                <span className="flex items-center gap-2">
                  {e.latestBestE1rmKg ? (
                    <span className="text-muted text-xs">
                      {Math.round(e.latestBestE1rmKg)}kg e1RM
                    </span>
                  ) : null}
                  <PerformanceBadge state={e.latestState} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

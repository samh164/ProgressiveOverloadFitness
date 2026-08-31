import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  fetchExerciseDetail,
  type ExerciseDetail,
} from "@/lib/data/exercise-progress";
import { analyzeTrend, type TrendLabel } from "@/lib/domain/comparison";
import { PerformanceBadge } from "@/components/workout/performance-badge";
import { E1rmChart } from "@/components/exercise/e1rm-chart";

export const dynamic = "force-dynamic";

/** Not a component — safe to call `Date.now()` here. */
function computeRecentTrend(history: ExerciseDetail["history"]): TrendLabel {
  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
  return analyzeTrend(
    history
      .filter((h) => new Date(h.date).getTime() >= ninetyDaysAgo)
      .map((h) => ({
        date: new Date(h.date),
        bestE1rmKg: h.bestE1rmKg,
        hadPrEvent: h.prTypes.length > 0,
      })),
  );
}

const TREND_LABELS: Record<string, string> = {
  improving: "Trending up over this period.",
  recovering: "Recovering — moving back toward your peak.",
  stable: "Stable over this period.",
  declining: "Trending down — consider a lighter reset if this continues.",
  insufficient_data: "Not enough sessions yet for a trend.",
};

export default async function ExerciseDetailPage({
  params,
}: {
  params: Promise<{ exerciseId: string }>;
}) {
  const { exerciseId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const detail = await fetchExerciseDetail(supabase, user.id, exerciseId);
  if (!detail) notFound();

  const latest = detail.history[detail.history.length - 1] ?? null;
  const trend = computeRecentTrend(detail.history);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{detail.exerciseName}</h1>
        <Link href="/exercises" className="text-muted text-sm">
          Exercises
        </Link>
      </header>

      {latest ? (
        <section className="grid grid-cols-3 gap-2 text-center">
          <div className="border-border bg-surface rounded-lg border p-2">
            <p className="text-muted text-xs">Latest</p>
            <p className="text-lg font-semibold">
              {latest.bestE1rmKg ? `${Math.round(latest.bestE1rmKg)}` : "—"}
            </p>
          </div>
          <div className="border-border bg-surface rounded-lg border p-2">
            <p className="text-muted text-xs">90D Best</p>
            <p className="text-lg font-semibold">
              {detail.recent90dBestE1rmKg
                ? Math.round(detail.recent90dBestE1rmKg)
                : "—"}
            </p>
          </div>
          <div className="border-border bg-surface rounded-lg border p-2">
            <p className="text-muted text-xs">All-Time</p>
            <p className="text-lg font-semibold">
              {detail.allTimeBestE1rmKg
                ? Math.round(detail.allTimeBestE1rmKg)
                : "—"}
            </p>
          </div>
        </section>
      ) : null}

      <p className="text-muted text-sm">{TREND_LABELS[trend]}</p>

      <E1rmChart
        points={detail.history.map((h) => ({
          date: h.date,
          bestE1rmKg: h.bestE1rmKg,
        }))}
      />

      {detail.history.length === 0 ? (
        <p className="text-muted text-sm">No completed sessions yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {[...detail.history].reverse().map((h) => (
            <li
              key={h.sessionExerciseId}
              className="border-border bg-surface rounded-lg border p-3"
            >
              <div className="mb-1 flex items-center justify-between">
                <Link
                  href={`/workout/${h.sessionId}/summary`}
                  className="text-sm font-medium"
                >
                  {new Date(h.date).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </Link>
                <PerformanceBadge state={h.performanceState} />
              </div>
              <p className="text-sm">
                {h.sets
                  .filter((s) => s.isCompleted)
                  .map((s) => `${s.weightKg ?? "–"}×${s.reps ?? "–"}`)
                  .join(", ")}
              </p>
              {h.bestE1rmKg ? (
                <p className="text-muted text-xs">
                  e1RM {Math.round(h.bestE1rmKg)}kg
                  {h.totalVolumeKg
                    ? ` · volume ${Math.round(h.totalVolumeKg)}kg`
                    : ""}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

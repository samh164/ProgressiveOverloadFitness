import { redirect } from "next/navigation";
import Link from "next/link";
import { startOfMonth, startOfWeek, endOfWeek, endOfMonth } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/theme-toggle";
import { startEmptyWorkout } from "@/app/workout/actions";
import { startWorkoutFromTemplate } from "@/app/templates/actions";
import { MonthCalendar } from "@/components/dashboard/month-calendar";
import {
  fetchAllSessions,
  fetchDashboardStats,
  fetchSessionsInRange,
} from "@/lib/data/dashboard";

function formatSessionDate(startedAt: string): string {
  return new Date(startedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

const STATE_LABELS: Record<string, string> = {
  improved: "improving",
  recovering: "recovering",
  stable: "stable",
  declined: "declined",
  pr: "PR",
};

// Reads the caller's session, so this page can never be statically prerendered.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const now = new Date();
  // A little padding either side of the calendar month so the leading/trailing
  // week's days (which belong to adjacent months) still show their dots.
  const calendarStart = startOfWeek(startOfMonth(now), { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(endOfMonth(now), { weekStartsOn: 1 });

  const [recentSessions, stats, calendarSessions, { data: templates }] =
    await Promise.all([
      fetchAllSessions(supabase, user.id, 5),
      fetchDashboardStats(supabase, user.id),
      fetchSessionsInRange(supabase, user.id, calendarStart, calendarEnd),
      supabase
        .from("workout_templates")
        .select("id, name")
        .eq("user_id", user.id)
        .eq("archived", false)
        .order("name")
        .limit(4),
    ]);

  const stateEntries = Object.entries(stats.exerciseStateCounts).filter(
    ([state]) => state !== "insufficient_data" && state !== "new",
  );

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Fitness</h1>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="border-border min-h-11 rounded-lg border px-4 text-sm"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <form action={startEmptyWorkout}>
        <button
          type="submit"
          className="bg-accent text-accent-foreground flex min-h-14 w-full items-center justify-center rounded-xl text-base font-semibold"
        >
          Start Empty Workout
        </button>
      </form>

      {templates && templates.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-muted text-sm font-semibold">Saved Workouts</h2>
            <Link href="/templates" className="text-muted text-xs">
              Manage
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {templates.map((t) => (
              <form
                key={t.id}
                action={startWorkoutFromTemplate.bind(null, t.id)}
              >
                <button
                  type="submit"
                  className="border-border bg-surface min-h-11 rounded-lg border px-3 text-sm font-medium"
                >
                  {t.name}
                </button>
              </form>
            ))}
          </div>
        </section>
      ) : (
        <Link
          href="/templates"
          className="text-muted text-center text-sm underline"
        >
          Save a workout you repeat often
        </Link>
      )}

      <section className="grid grid-cols-2 gap-2">
        <div className="border-border bg-surface rounded-xl border p-3">
          <p className="text-muted text-xs">This week</p>
          <p className="text-2xl font-semibold">{stats.workoutsThisWeek}</p>
          <p className="text-muted text-xs">workouts</p>
        </div>
        <div className="border-border bg-surface rounded-xl border p-3">
          <p className="text-muted text-xs">Streak</p>
          <p className="text-2xl font-semibold">{stats.currentStreakDays}</p>
          <p className="text-muted text-xs">days</p>
        </div>
        <div className="border-border bg-surface rounded-xl border p-3">
          <p className="text-muted text-xs">Bodyweight</p>
          <p className="text-2xl font-semibold">
            {stats.latestBodyweightKg ?? "—"}
          </p>
          <p className="text-muted text-xs">kg</p>
        </div>
        <div className="border-border bg-surface rounded-xl border p-3">
          <p className="text-muted text-xs">PRs (30d)</p>
          <p className="text-2xl font-semibold">{stats.prCountLast30Days}</p>
          <p className="text-muted text-xs">records</p>
        </div>
      </section>

      {stateEntries.length > 0 ? (
        <p className="text-muted text-sm">
          {stateEntries
            .map(([state, count]) => `${count} ${STATE_LABELS[state] ?? state}`)
            .join(" · ")}
        </p>
      ) : null}

      <section className="border-border bg-surface rounded-xl border p-3">
        <MonthCalendar
          monthAnchorIso={now.toISOString()}
          sessions={calendarSessions}
        />
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/history"
          className="border-border flex min-h-11 items-center justify-center rounded-lg border text-sm font-medium"
        >
          Full History
        </Link>
        <Link
          href="/exercises"
          className="border-border flex min-h-11 items-center justify-center rounded-lg border text-sm font-medium"
        >
          Exercises
        </Link>
        <Link
          href="/bodyweight"
          className="border-border flex min-h-11 items-center justify-center rounded-lg border text-sm font-medium"
        >
          Bodyweight
        </Link>
        <Link
          href="/programs"
          className="border-border flex min-h-11 items-center justify-center rounded-lg border text-sm font-medium"
        >
          Programs
        </Link>
      </div>

      {recentSessions.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-muted text-sm font-semibold">Recent Sessions</h2>
          <ul className="flex flex-col gap-2">
            {recentSessions.map((s) => (
              <li key={s.id}>
                <Link
                  href={
                    s.status === "completed" ? `/workout/${s.id}/summary` : "#"
                  }
                  className="border-border bg-surface flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                >
                  <span>{s.name}</span>
                  <span className="text-muted">
                    {formatSessionDate(s.started_at)}
                    {s.status === "discarded" ? " · discarded" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-muted text-sm">
          Your finished workouts will show up here.
        </p>
      )}
    </main>
  );
}

// Data layer for the dashboard and history calendar (CLAUDE.md sections 34,
// 40). Server-only.

import type { SupabaseClient } from "@supabase/supabase-js";
import { startOfWeek, endOfWeek } from "date-fns";
import type { Database } from "@/lib/supabase/database.types";
import { calculateCurrentStreak } from "@/lib/domain/streak";
import type { PerformanceState } from "@/lib/domain/types";
import { fetchLatestBodyweight } from "@/lib/data/exercise-history";

type TypedClient = SupabaseClient<Database>;

export interface SessionSummaryRow {
  id: string;
  name: string;
  status: string;
  started_at: string;
  ended_at: string | null;
}

/** All of a user's completed/discarded sessions, most recent first. */
export async function fetchAllSessions(
  supabase: TypedClient,
  userId: string,
  limit?: number,
): Promise<SessionSummaryRow[]> {
  let query = supabase
    .from("workout_sessions")
    .select("id, name, status, started_at, ended_at")
    .eq("user_id", userId)
    .in("status", ["completed", "discarded"])
    .order("started_at", { ascending: false });

  if (limit) query = query.limit(limit);

  const { data } = await query;
  return data ?? [];
}

export interface DashboardStats {
  workoutsThisWeek: number;
  currentStreakDays: number;
  latestBodyweightKg: number | null;
  prCountLast30Days: number;
  exerciseStateCounts: Partial<Record<PerformanceState, number>>;
}

/** Aggregate compact dashboard stats (CLAUDE.md section 34 "Current Progress"). */
export async function fetchDashboardStats(
  supabase: TypedClient,
  userId: string,
): Promise<DashboardStats> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

  const [{ data: completedSessions }, { data: recentPrs }, latestBodyweight] =
    await Promise.all([
      supabase
        .from("workout_sessions")
        .select("started_at")
        .eq("user_id", userId)
        .eq("status", "completed")
        .gte("started_at", oneYearAgo.toISOString()),
      supabase
        .from("personal_records")
        .select("id")
        .eq("user_id", userId)
        .gte("achieved_at", thirtyDaysAgo.toISOString()),
      fetchLatestBodyweight(supabase, userId),
    ]);

  const sessionDates = (completedSessions ?? []).map(
    (s) => new Date(s.started_at),
  );
  const workoutsThisWeek = sessionDates.filter(
    (d) => d >= weekStart && d <= weekEnd,
  ).length;

  const { data: latestMetricsPerExercise } = await supabase
    .from("exercise_session_metrics")
    .select("exercise_id, performance_state, calculated_at")
    .eq("user_id", userId)
    .order("calculated_at", { ascending: false });

  const seenExerciseIds = new Set<string>();
  const exerciseStateCounts: Partial<Record<PerformanceState, number>> = {};
  for (const row of latestMetricsPerExercise ?? []) {
    if (seenExerciseIds.has(row.exercise_id)) continue;
    seenExerciseIds.add(row.exercise_id);
    const state = row.performance_state as PerformanceState;
    exerciseStateCounts[state] = (exerciseStateCounts[state] ?? 0) + 1;
  }

  return {
    workoutsThisWeek,
    currentStreakDays: calculateCurrentStreak(sessionDates, now),
    latestBodyweightKg: latestBodyweight?.weightKg ?? null,
    prCountLast30Days: (recentPrs ?? []).length,
    exerciseStateCounts,
  };
}

export interface CalendarSession {
  id: string;
  name: string;
  startedAt: string; // ISO timestamp; bucket into local calendar days client-side (CLAUDE.md section 44)
}

/**
 * Completed sessions within [start, end]. Returns raw timestamps rather
 * than pre-bucketed days: bucketing by calendar day must happen in the
 * visitor's local timezone (CLAUDE.md section 44), which only the client
 * reliably knows.
 */
export async function fetchSessionsInRange(
  supabase: TypedClient,
  userId: string,
  start: Date,
  end: Date,
): Promise<CalendarSession[]> {
  const { data } = await supabase
    .from("workout_sessions")
    .select("id, name, started_at")
    .eq("user_id", userId)
    .eq("status", "completed")
    .gte("started_at", start.toISOString())
    .lte("started_at", end.toISOString())
    .order("started_at");

  return (data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    startedAt: s.started_at,
  }));
}

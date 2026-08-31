// Simple training-consistency streak (CLAUDE.md section 34: "recent training
// streak/consistency"). Pure function — dates in, a count out.

import { format, subDays } from "date-fns";

const DATE_KEY_FORMAT = "yyyy-MM-dd";

/**
 * Consecutive calendar days, walking backward from today, with at least one
 * completed session. Today itself is allowed to be "pending" (no session
 * yet) without breaking a streak that's otherwise continuous through
 * yesterday — training days, not calendar-clock days, are what count.
 */
export function calculateCurrentStreak(
  trainingDates: Date[],
  today: Date = new Date(),
): number {
  const dateKeys = new Set(
    trainingDates.map((d) => format(d, DATE_KEY_FORMAT)),
  );

  let cursor = today;
  if (!dateKeys.has(format(cursor, DATE_KEY_FORMAT))) {
    cursor = subDays(cursor, 1);
  }

  let streak = 0;
  while (dateKeys.has(format(cursor, DATE_KEY_FORMAT))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }

  return streak;
}

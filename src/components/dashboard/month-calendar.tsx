"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { CalendarSession } from "@/lib/data/dashboard";

const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

/**
 * A basic month view of past workouts — history, not a scheduler (CLAUDE.md
 * section 14: V1 does not do enforced calendar scheduling). Buckets
 * sessions by the visitor's local calendar day, since only the client
 * reliably knows that (section 44).
 */
export function MonthCalendar({
  monthAnchorIso,
  sessions,
}: {
  monthAnchorIso: string;
  sessions: CalendarSession[];
}) {
  const monthAnchor = useMemo(() => new Date(monthAnchorIso), [monthAnchorIso]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthAnchor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(monthAnchor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [monthAnchor]);

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, CalendarSession[]>();
    for (const session of sessions) {
      const key = format(new Date(session.startedAt), "yyyy-MM-dd");
      const list = map.get(key) ?? [];
      list.push(session);
      map.set(key, list);
    }
    return map;
  }, [sessions]);

  return (
    <div>
      <p className="text-muted mb-2 text-sm font-semibold">
        {format(monthAnchor, "MMMM yyyy")}
      </p>
      <div className="text-muted grid grid-cols-7 gap-1 text-center text-xs">
        {WEEKDAY_LABELS.map((label, i) => (
          <div key={i}>{label}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const daySessions = sessionsByDay.get(key) ?? [];
          const inMonth = isSameMonth(day, monthAnchor);
          const single = daySessions.length === 1 ? daySessions[0] : null;

          const cellContent = (
            <div
              className={`flex aspect-square flex-col items-center justify-center rounded-lg text-xs ${
                inMonth ? "text-foreground" : "text-muted/40"
              } ${isToday(day) ? "border-accent border" : ""} ${
                daySessions.length > 0 ? "bg-accent/15 font-medium" : ""
              }`}
            >
              <span>{format(day, "d")}</span>
              {daySessions.length > 0 ? (
                <span
                  className="bg-accent mt-0.5 size-1.5 rounded-full"
                  aria-hidden
                />
              ) : null}
            </div>
          );

          return (
            <div key={key}>
              {single ? (
                <Link
                  href={`/workout/${single.id}/summary`}
                  aria-label={`${single.name} on ${format(day, "MMMM d")}`}
                >
                  {cellContent}
                </Link>
              ) : daySessions.length > 1 ? (
                <Link
                  href="/history"
                  aria-label={`${daySessions.length} workouts on ${format(day, "MMMM d")}`}
                >
                  {cellContent}
                </Link>
              ) : (
                cellContent
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

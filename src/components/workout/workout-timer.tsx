"use client";

import { useEffect, useState } from "react";

function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** Elapsed time derived from a timestamp, not an in-memory counter (CLAUDE.md section 17). */
export function WorkoutTimer({ startedAt }: { startedAt: string }) {
  const startedAtMs = new Date(startedAt).getTime();
  const [elapsed, setElapsed] = useState(() => Date.now() - startedAtMs);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Date.now() - startedAtMs);
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAtMs]);

  return (
    <span className="text-muted font-mono text-sm" suppressHydrationWarning>
      {formatElapsed(elapsed)}
    </span>
  );
}

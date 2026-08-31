import type { PerformanceState } from "@/lib/domain/types";

const LABELS: Record<PerformanceState, string> = {
  new: "New",
  pr: "PR",
  improved: "Improved",
  recovering: "Recovering",
  stable: "Stable",
  declined: "Below Previous",
  insufficient_data: "Insufficient Data",
};

// Text-distinguishable, not color-only (CLAUDE.md section 46): the label
// itself carries the meaning, color is a secondary cue.
const STYLES: Record<PerformanceState, string> = {
  new: "bg-surface-raised text-foreground",
  pr: "bg-accent text-accent-foreground",
  improved: "bg-accent/15 text-accent",
  recovering: "bg-accent/15 text-accent",
  stable: "bg-surface-raised text-muted",
  declined: "bg-danger/15 text-danger",
  insufficient_data: "bg-surface-raised text-muted",
};

export function PerformanceBadge({ state }: { state: PerformanceState }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[state]}`}
    >
      {LABELS[state]}
    </span>
  );
}

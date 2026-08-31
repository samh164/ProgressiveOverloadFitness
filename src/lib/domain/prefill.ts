// Prefilling a new set from the previous comparable session (CLAUDE.md
// section 15: "prefill the new set using the previous comparable set").

import type { WorkingSetPerformance } from "@/lib/domain/types";

/**
 * Picks what to prefill set number `index` (0-based) with, given the
 * previous session's comparable sets in original order. Extra sets beyond
 * what was done last time reuse the last known set rather than going blank.
 */
export function pickPrefillSet(
  previousSets: WorkingSetPerformance[],
  index: number,
): WorkingSetPerformance | null {
  if (previousSets.length === 0) return null;
  const clampedIndex = Math.min(index, previousSets.length - 1);
  return previousSets[clampedIndex];
}

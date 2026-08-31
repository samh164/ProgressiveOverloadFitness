// Next-session target generation via double progression (CLAUDE.md sections
// 22, 23, 29, 31).

import type { TrainingPhase, WorkingSetPerformance } from "@/lib/domain/types";

export interface RepRange {
  min: number;
  max: number;
}

export interface NextTargetSuggestion {
  suggestedWeightKg: number | null;
  suggestedRepMin: number | null;
  suggestedRepMax: number | null;
  suggestedTotalRepDelta: number | null;
  reasonCode: string;
  reasonText: string;
}

const DEFAULT_INCREMENT_KG = 2.5;

export interface SuggestNextTargetParams {
  /** Today's comparable working sets for this exercise. */
  workingSets: WorkingSetPerformance[];
  repRange: RepRange | null;
  preferredIncrementKg: number | null;
  trainingPhase?: TrainingPhase;
  /**
   * Only consulted when `repRange` is null: recent history suggests the
   * user is ready for more load rather than another rep (CLAUDE.md
   * section 31, "If no rep range exists").
   */
  repeatedStrongPerformance?: boolean;
}

/**
 * Suggests the next session's target using double progression: build reps
 * to the top of the range, then increase load (CLAUDE.md section 22).
 * Never blocks progression during a cut (section 29) — only the copy differs.
 */
export function suggestNextTarget(
  params: SuggestNextTargetParams,
): NextTargetSuggestion {
  const { workingSets, repRange, trainingPhase } = params;
  const increment = params.preferredIncrementKg ?? DEFAULT_INCREMENT_KG;
  const totalReps = workingSets.reduce((sum, s) => sum + s.reps, 0);
  const topWeightKg = Math.max(...workingSets.map((s) => s.weightKg));

  if (repRange) {
    const allAtTop = workingSets.every((s) => s.reps >= repRange.max);

    if (allAtTop) {
      const nextWeightKg = topWeightKg + increment;
      const reasonText =
        trainingPhase === "cut"
          ? `Target achieved. Increase to the next practical load (${nextWeightKg}kg) and work from the lower end of the rep range.`
          : `Target achieved. Increase to ${nextWeightKg}kg and work from the lower end of the rep range.`;

      return {
        suggestedWeightKg: nextWeightKg,
        suggestedRepMin: repRange.min,
        suggestedRepMax: repRange.max,
        suggestedTotalRepDelta: null,
        reasonCode: "rep_range_top_reached",
        reasonText,
      };
    }

    return {
      suggestedWeightKg: topWeightKg,
      suggestedRepMin: repRange.min,
      suggestedRepMax: repRange.max,
      suggestedTotalRepDelta: 1,
      reasonCode: "build_reps_first",
      reasonText: `Same load, aim for at least ${totalReps + 1} total reps across your working sets.`,
    };
  }

  if (params.repeatedStrongPerformance) {
    const nextWeightKg = topWeightKg + increment;
    return {
      suggestedWeightKg: nextWeightKg,
      suggestedRepMin: null,
      suggestedRepMax: null,
      suggestedTotalRepDelta: null,
      reasonCode: "no_rep_range_load_increase",
      reasonText: `Strong recent performance. Try ${nextWeightKg}kg next session.`,
    };
  }

  return {
    suggestedWeightKg: topWeightKg,
    suggestedRepMin: null,
    suggestedRepMax: null,
    suggestedTotalRepDelta: 1,
    reasonCode: "no_rep_range_add_rep",
    reasonText: `Same load, aim for at least ${totalReps + 1} total reps.`,
  };
}

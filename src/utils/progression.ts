/**
 * Progressive-overload targets for one work piece.
 *
 * The live number is `currentTotal`. Per-set targets come only from that
 * total, the progress step, and the set count: the total is split into
 * step-sized units and dealt out evenly, with every remainder unit placed
 * on the last sets. From a flat 50 / 5 / 5 that wave is:
 *
 *   10 10 10 10 10
 *   10 10 10 10 15
 *   10 10 10 15 15
 *   ...
 *   15 15 15 15 15
 *   15 15 15 15 20
 *
 * Failure policy (consecutive streak, chosen here):
 * A success is every set checked. It resets the streak to 0 and adds one
 * step to the total. The first miss of a streak leaves the total unchanged.
 * The second consecutive miss, and every further consecutive miss, subtracts
 * one step. Because remainder units sit on the last sets, subtraction lowers
 * the first set when the sets are level, then the next set, and so on — the
 * mirror of the increase order. The total never drops below zero.
 */

export const FAILURES_BEFORE_DECREASE = 2;

export interface ProgressState {
  currentTotal: number;
  progressStep: number;
  setCount: number;
  consecutiveFailures: number;
}

export type ProgressChange = "increased" | "decreased" | "unchanged";

export interface ProgressResult {
  currentTotal: number;
  consecutiveFailures: number;
  sets: number[];
  changed: ProgressChange;
}

export interface WorkPieceInput {
  description: string;
  initialProgress: number;
  progressStep: number;
  setCount: number;
}

export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) {
    return "";
  }
  const rounded = Math.round(value * 1e6) / 1e6;
  return String(rounded);
}

function isMultiple(value: number, step: number): boolean {
  if (!(step > 0) || !Number.isFinite(value)) {
    return false;
  }
  const nearest = Math.round(value / step);
  return Math.abs(value - nearest * step) <= Math.max(1e-8, Math.abs(step) * 1e-8);
}

export function validateWorkPiece(input: WorkPieceInput): string | null {
  if (!input.description || !input.description.trim()) {
    return "Enter a description.";
  }
  if (!Number.isFinite(input.progressStep) || input.progressStep <= 0) {
    return "Progress step must be a positive number.";
  }
  if (!Number.isInteger(input.setCount) || input.setCount < 1) {
    return "Set count must be a positive whole number.";
  }
  if (!Number.isFinite(input.initialProgress) || input.initialProgress <= 0) {
    return "Initial progress must be a positive number.";
  }
  if (!isMultiple(input.initialProgress, input.progressStep)) {
    return "Initial progress must be a multiple of the progress step.";
  }
  const perSet = input.initialProgress / input.setCount;
  if (!isMultiple(perSet, input.progressStep)) {
    return `Each set would be ${formatAmount(
      perSet
    )} (initial progress ÷ set count). That must be a multiple of the progress step.`;
  }
  return null;
}

export function distributeSets(total: number, step: number, setCount: number): number[] {
  if (!(step > 0) || !Number.isInteger(setCount) || setCount < 1) {
    return [];
  }
  const wholeUnits = Math.max(0, Math.round(Math.max(0, total) / step));
  const baseUnits = Math.floor(wholeUnits / setCount);
  const extraSets = wholeUnits % setCount;
  const sets = new Array<number>(setCount).fill(baseUnits * step);
  for (let i = 0; i < extraSets; i++) {
    sets[setCount - 1 - i] += step;
  }
  return sets;
}

export function isWorkPieceSuccessful(
  checked: readonly boolean[] | undefined,
  setCount: number
): boolean {
  return !!checked && setCount > 0 && checked.length === setCount && checked.every(Boolean);
}

export function applySessionResult(state: ProgressState, success: boolean): ProgressResult {
  const { progressStep, setCount } = state;
  if (!(progressStep > 0) || !Number.isInteger(setCount) || setCount < 1) {
    return {
      currentTotal: state.currentTotal,
      consecutiveFailures: state.consecutiveFailures,
      sets: [],
      changed: "unchanged",
    };
  }

  if (success) {
    const currentTotal = state.currentTotal + progressStep;
    return {
      currentTotal,
      consecutiveFailures: 0,
      sets: distributeSets(currentTotal, progressStep, setCount),
      changed: "increased",
    };
  }

  const consecutiveFailures = state.consecutiveFailures + 1;
  if (consecutiveFailures >= FAILURES_BEFORE_DECREASE) {
    const currentTotal = Math.max(0, state.currentTotal - progressStep);
    return {
      currentTotal,
      consecutiveFailures,
      sets: distributeSets(currentTotal, progressStep, setCount),
      changed: currentTotal < state.currentTotal ? "decreased" : "unchanged",
    };
  }

  return {
    currentTotal: state.currentTotal,
    consecutiveFailures,
    sets: distributeSets(state.currentTotal, progressStep, setCount),
    changed: "unchanged",
  };
}

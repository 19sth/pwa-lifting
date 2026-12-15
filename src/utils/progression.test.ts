import {
  FAILURES_BEFORE_DECREASE,
  applySessionResult,
  distributeSets,
  isWorkPieceSuccessful,
  validateWorkPiece,
  ProgressState,
} from "./progression";

const STEP = 5;
const SETS = 5;

function piece(total: number, failures = 0): ProgressState {
  return {
    currentTotal: total,
    progressStep: STEP,
    setCount: SETS,
    consecutiveFailures: failures,
  };
}

function after(state: ProgressState, success: boolean): ProgressState & { sets: number[] } {
  const result = applySessionResult(state, success);
  return {
    currentTotal: result.currentTotal,
    progressStep: state.progressStep,
    setCount: state.setCount,
    consecutiveFailures: result.consecutiveFailures,
    sets: result.sets,
  };
}

describe("distributeSets", () => {
  it("splits a level total into equal step multiples", () => {
    expect(distributeSets(50, 5, 5)).toEqual([10, 10, 10, 10, 10]);
  });

  it("is deterministic for the same total, step, and set count", () => {
    expect(distributeSets(60, 5, 5)).toEqual([10, 10, 10, 15, 15]);
    expect(distributeSets(60, 5, 5)).toEqual(distributeSets(60, 5, 5));
  });
});

describe("applySessionResult", () => {
  it("adds one step from the last set", () => {
    const result = applySessionResult(piece(50), true);
    expect(result.changed).toBe("increased");
    expect(result.currentTotal).toBe(55);
    expect(result.consecutiveFailures).toBe(0);
    expect(result.sets).toEqual([10, 10, 10, 10, 15]);
  });

  it("fills a full cycle from the end, then starts the next cycle on the last set", () => {
    let state = piece(50);
    const wave = [
      [10, 10, 10, 10, 15],
      [10, 10, 10, 15, 15],
      [10, 10, 15, 15, 15],
      [10, 15, 15, 15, 15],
      [15, 15, 15, 15, 15],
      [15, 15, 15, 15, 20],
    ];

    wave.forEach((expected, index) => {
      const next = after(state, true);
      expect(next.sets).toEqual(expected);
      expect(next.currentTotal).toBe(50 + STEP * (index + 1));
      state = next;
    });
  });

  it("does not increase on a failure", () => {
    const result = applySessionResult(piece(50), false);
    expect(result.changed).toBe("unchanged");
    expect(result.currentTotal).toBe(50);
    expect(result.consecutiveFailures).toBe(1);
    expect(result.sets).toEqual([10, 10, 10, 10, 10]);
  });

  it("decreases from the first set after two consecutive failures, then continues forward", () => {
    expect(FAILURES_BEFORE_DECREASE).toBe(2);

    const level = piece(75);
    expect(distributeSets(75, 5, 5)).toEqual([15, 15, 15, 15, 15]);

    const firstMiss = applySessionResult(level, false);
    expect(firstMiss.changed).toBe("unchanged");
    expect(firstMiss.sets).toEqual([15, 15, 15, 15, 15]);
    expect(firstMiss.consecutiveFailures).toBe(1);

    let state = after(piece(75), false);
    const decreasing = [
      [10, 15, 15, 15, 15],
      [10, 10, 15, 15, 15],
      [10, 10, 10, 15, 15],
      [10, 10, 10, 10, 15],
      [10, 10, 10, 10, 10],
    ];

    decreasing.forEach((expected) => {
      const next = after(state, false);
      expect(next.sets).toEqual(expected);
      expect(next.consecutiveFailures).toBeGreaterThanOrEqual(FAILURES_BEFORE_DECREASE);
      state = next;
    });
  });

  it("resets the streak on success so the next single miss does not decrease", () => {
    const missed = after(piece(50), false);
    expect(missed.consecutiveFailures).toBe(1);

    const succeeded = after(missed, true);
    expect(succeeded.currentTotal).toBe(55);
    expect(succeeded.consecutiveFailures).toBe(0);
    expect(succeeded.sets).toEqual([10, 10, 10, 10, 15]);

    const missedAgain = applySessionResult(succeeded, false);
    expect(missedAgain.changed).toBe("unchanged");
    expect(missedAgain.currentTotal).toBe(55);
    expect(missedAgain.sets).toEqual([10, 10, 10, 10, 15]);
  });

  it("does not drop the total below zero", () => {
    const emptied = applySessionResult(piece(0, 1), false);
    expect(emptied.currentTotal).toBe(0);
    expect(emptied.sets).toEqual([0, 0, 0, 0, 0]);
    expect(emptied.changed).toBe("unchanged");

    const recovered = applySessionResult(piece(0, 5), true);
    expect(recovered.sets).toEqual([0, 0, 0, 0, 5]);
  });
});

describe("validateWorkPiece", () => {
  const valid = {
    description: "Bench",
    initialProgress: 50,
    progressStep: 5,
    setCount: 5,
  };

  it("accepts an initial total whose even split is a multiple of the step", () => {
    expect(validateWorkPiece(valid)).toBeNull();
    expect(validateWorkPiece({ ...valid, initialProgress: 25, setCount: 5 })).toBeNull();
  });

  it("rejects an initial progress that is not a multiple of the step", () => {
    expect(validateWorkPiece({ ...valid, initialProgress: 52 })).toBe(
      "Initial progress must be a multiple of the progress step."
    );
  });

  it("rejects a per-set split that is not a multiple of the step", () => {
    expect(validateWorkPiece({ ...valid, initialProgress: 40 })).toBe(
      "Each set would be 8 (initial progress ÷ set count). That must be a multiple of the progress step."
    );
    expect(validateWorkPiece({ ...valid, initialProgress: 55 })).toMatch(/multiple of the progress step/);
  });

  it("rejects empty text, non-positive numbers, and a fractional set count", () => {
    expect(validateWorkPiece({ ...valid, description: "  " })).toBe("Enter a description.");
    expect(validateWorkPiece({ ...valid, progressStep: 0 })).toBe(
      "Progress step must be a positive number."
    );
    expect(validateWorkPiece({ ...valid, initialProgress: 0 })).toBe(
      "Initial progress must be a positive number."
    );
    expect(validateWorkPiece({ ...valid, setCount: 2.5 })).toBe(
      "Set count must be a positive whole number."
    );
  });
});

describe("isWorkPieceSuccessful", () => {
  it("requires every set to be checked", () => {
    expect(isWorkPieceSuccessful([true, true, true], 3)).toBe(true);
    expect(isWorkPieceSuccessful([true, false, true], 3)).toBe(false);
    expect(isWorkPieceSuccessful([true], 3)).toBe(false);
    expect(isWorkPieceSuccessful(undefined, 3)).toBe(false);
  });
});

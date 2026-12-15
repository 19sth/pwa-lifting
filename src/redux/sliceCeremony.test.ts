import { distributeSets } from "../utils/progression";
import reducer, {
  addCeremony,
  addWorkPiece,
  finishSession,
  openSession,
  toggleSet,
} from "./sliceCeremony";

function withBench() {
  let state = reducer(undefined, { type: "init" });
  state = reducer(state, addCeremony({ name: "PUSH" }));
  state = reducer(
    state,
    addWorkPiece({
      ceremonyId: 1,
      description: "Bench",
      initialProgress: 50,
      progressStep: 5,
      setCount: 5,
    })
  );
  return state;
}

describe("ceremony session progression", () => {
  it("rejects a work piece whose per-set split is not a step multiple", () => {
    let state = reducer(undefined, { type: "init" });
    state = reducer(state, addCeremony({ name: "PUSH" }));
    state = reducer(
      state,
      addWorkPiece({
        ceremonyId: 1,
        description: "Bench",
        initialProgress: 40,
        progressStep: 5,
        setCount: 5,
      })
    );
    expect(state.ceremonies[0].workPieces).toHaveLength(0);
  });

  it("raises the last set after a fully checked session", () => {
    let state = withBench();
    state = reducer(state, openSession(1));
    for (let index = 0; index < 5; index++) {
      state = reducer(
        state,
        toggleSet({ ceremonyId: 1, workPieceId: 1, setIndex: index })
      );
    }
    state = reducer(state, finishSession(1));

    const piece = state.ceremonies[0].workPieces[0];
    expect(piece.currentTotal).toBe(55);
    expect(piece.consecutiveFailures).toBe(0);
    expect(distributeSets(piece.currentTotal, piece.progressStep, piece.setCount)).toEqual([
      10, 10, 10, 10, 15,
    ]);
    expect(state.activeSessions).toHaveLength(0);
  });

  it("keeps the load on one miss and drops the first set on the second", () => {
    let state = withBench();

    const miss = () => {
      state = reducer(state, openSession(1));
      state = reducer(state, finishSession(1));
    };

    miss();
    let piece = state.ceremonies[0].workPieces[0];
    expect(piece.currentTotal).toBe(50);
    expect(piece.consecutiveFailures).toBe(1);
    expect(distributeSets(piece.currentTotal, piece.progressStep, piece.setCount)).toEqual([
      10, 10, 10, 10, 10,
    ]);

    miss();
    piece = state.ceremonies[0].workPieces[0];
    expect(piece.currentTotal).toBe(45);
    expect(piece.consecutiveFailures).toBe(2);
    expect(distributeSets(piece.currentTotal, piece.progressStep, piece.setCount)).toEqual([
      5, 10, 10, 10, 10,
    ]);
  });
});

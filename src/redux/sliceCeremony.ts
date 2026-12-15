import type { PayloadAction } from "@reduxjs/toolkit";
import { createSlice } from "@reduxjs/toolkit";
import {
  applySessionResult,
  isWorkPieceSuccessful,
  validateWorkPiece,
} from "../utils/progression";

export interface WorkPiece {
  id: number;
  description: string;
  progressStep: number;
  setCount: number;
  currentTotal: number;
  consecutiveFailures: number;
}

export interface Ceremony {
  id: number;
  name: string;
  workPieces: WorkPiece[];
}

export interface SessionChecks {
  workPieceId: number;
  checked: boolean[];
}

export interface ActiveSession {
  ceremonyId: number;
  checks: SessionChecks[];
}

export interface CeremonyState {
  ceremonies: Ceremony[];
  activeSessions: ActiveSession[];
}

export interface AddWorkPiecePayload {
  ceremonyId: number;
  description: string;
  initialProgress: number;
  progressStep: number;
  setCount: number;
}

const initialState: CeremonyState = {
  ceremonies: [],
  activeSessions: [],
};

function nextId(ids: number[]): number {
  if (ids.length === 0) {
    return 1;
  }
  return Math.max(...ids) + 1;
}

export const ceremonySlice = createSlice({
  name: "ceremony",
  initialState,
  reducers: {
    addCeremony: (state, action: PayloadAction<{ name: string }>) => {
      const name = action.payload.name.trim();
      if (!name) {
        return;
      }
      state.ceremonies.push({
        id: nextId(state.ceremonies.map((ceremony) => ceremony.id)),
        name,
        workPieces: [],
      });
    },
    deleteCeremony: (state, action: PayloadAction<number>) => {
      state.ceremonies = state.ceremonies.filter((ceremony) => ceremony.id !== action.payload);
      state.activeSessions = state.activeSessions.filter(
        (session) => session.ceremonyId !== action.payload
      );
    },
    addWorkPiece: (state, action: PayloadAction<AddWorkPiecePayload>) => {
      const ceremony = state.ceremonies.find(
        (item) => item.id === action.payload.ceremonyId
      );
      if (!ceremony || validateWorkPiece(action.payload)) {
        return;
      }
      ceremony.workPieces.push({
        id: nextId(ceremony.workPieces.map((piece) => piece.id)),
        description: action.payload.description.trim(),
        progressStep: action.payload.progressStep,
        setCount: action.payload.setCount,
        currentTotal: action.payload.initialProgress,
        consecutiveFailures: 0,
      });
    },
    removeWorkPiece: (
      state,
      action: PayloadAction<{ ceremonyId: number; workPieceId: number }>
    ) => {
      const ceremony = state.ceremonies.find(
        (item) => item.id === action.payload.ceremonyId
      );
      if (!ceremony) {
        return;
      }
      ceremony.workPieces = ceremony.workPieces.filter(
        (piece) => piece.id !== action.payload.workPieceId
      );
      const session = state.activeSessions.find(
        (item) => item.ceremonyId === action.payload.ceremonyId
      );
      if (!session) {
        return;
      }
      session.checks = session.checks.filter(
        (checks) => checks.workPieceId !== action.payload.workPieceId
      );
      if (session.checks.length === 0) {
        state.activeSessions = state.activeSessions.filter(
          (item) => item.ceremonyId !== action.payload.ceremonyId
        );
      }
    },
    openSession: (state, action: PayloadAction<number>) => {
      const ceremony = state.ceremonies.find((item) => item.id === action.payload);
      if (!ceremony || ceremony.workPieces.length === 0) {
        return;
      }
      const existing = state.activeSessions.find(
        (session) => session.ceremonyId === ceremony.id
      );
      if (existing) {
        return;
      }
      state.activeSessions.push({
        ceremonyId: ceremony.id,
        checks: ceremony.workPieces.map((piece) => ({
          workPieceId: piece.id,
          checked: Array.from({ length: piece.setCount }, () => false),
        })),
      });
    },
    toggleSet: (
      state,
      action: PayloadAction<{ ceremonyId: number; workPieceId: number; setIndex: number }>
    ) => {
      const session = state.activeSessions.find(
        (item) => item.ceremonyId === action.payload.ceremonyId
      );
      const checks = session?.checks.find(
        (item) => item.workPieceId === action.payload.workPieceId
      );
      const index = action.payload.setIndex;
      if (!checks || index < 0 || index >= checks.checked.length) {
        return;
      }
      checks.checked[index] = !checks.checked[index];
    },
    finishSession: (state, action: PayloadAction<number>) => {
      const ceremony = state.ceremonies.find((item) => item.id === action.payload);
      const session = state.activeSessions.find(
        (item) => item.ceremonyId === action.payload
      );
      if (!ceremony || !session) {
        return;
      }
      for (const piece of ceremony.workPieces) {
        const checks = session.checks.find((item) => item.workPieceId === piece.id);
        if (!checks) {
          continue;
        }
        const next = applySessionResult(
          {
            currentTotal: piece.currentTotal,
            progressStep: piece.progressStep,
            setCount: piece.setCount,
            consecutiveFailures: piece.consecutiveFailures ?? 0,
          },
          isWorkPieceSuccessful(checks.checked, piece.setCount)
        );
        piece.currentTotal = next.currentTotal;
        piece.consecutiveFailures = next.consecutiveFailures;
      }
      state.activeSessions = state.activeSessions.filter(
        (item) => item.ceremonyId !== action.payload
      );
    },
  },
});

export const {
  addCeremony,
  deleteCeremony,
  addWorkPiece,
  removeWorkPiece,
  openSession,
  toggleSet,
  finishSession,
} = ceremonySlice.actions;

export default ceremonySlice.reducer;

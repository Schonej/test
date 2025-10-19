// File: /stores/useScoreInputStore.ts
import { create } from 'zustand';

export type ScoreInputState = {
  takedowns: number;
  nearFalls: number[]; // stores near fall point values
  reversals: number;
  escapes: number;
  penaltyPoints: number;
  stallingCalls: number;
  bloodTimeRemaining: number; // seconds
  disqualified: boolean;
  disqualificationReason: 'Stalling' | 'Penalty' | null;
};

type ScoreInputStore = {
  scoreState: ScoreInputState;
  updateScore: (updates: Partial<ScoreInputState>) => void;
  resetScore: () => void;
  incrementStalling: () => void;
  incrementPenalty: () => void;
  addNearFall: (points: number) => void;
  setBloodTime: (seconds: number) => void;
  getTotalScore: () => number;
};

const initialScoreState: ScoreInputState = {
  takedowns: 0,
  nearFalls: [],
  reversals: 0,
  escapes: 0,
  penaltyPoints: 0,
  stallingCalls: 0,
  bloodTimeRemaining: 0,
  disqualified: false,
  disqualificationReason: null,
};

export const useScoreInputStore = create<ScoreInputStore>((set, get) => ({
  scoreState: { ...initialScoreState },

  updateScore: (updates) =>
    set((state) => ({
      scoreState: { ...state.scoreState, ...updates },
    })),

  resetScore: () => set({ scoreState: { ...initialScoreState } }),

  incrementStalling: () => {
    const { stallingCalls, penaltyPoints } = get().scoreState;
    let penalty = 0;
    let disqualified = false;
    let disqualificationReason: 'Stalling' | 'Penalty' | null = null;


    switch (stallingCalls + 1) {
      case 2:
      case 3:
        penalty = 1;
        break;
      case 4:
      case 5:
        penalty = 2;
        break;
      case 6:
        disqualified = true;
        disqualificationReason = 'Stalling';
        break;
    }

    set((state) => ({
      scoreState: {
        ...state.scoreState,
        stallingCalls: stallingCalls + 1,
        penaltyPoints: penaltyPoints + penalty,
        disqualified,
        disqualificationReason,
      },
    }));
  },

  incrementPenalty: () => {
    const { penaltyPoints } = get().scoreState;
    const newPenalty = penaltyPoints >= 4 ? 2 : 1;
    const disqualified = penaltyPoints + newPenalty >= 5;
    const disqualificationReason = disqualified ? 'Penalty' : null;

    set((state) => ({
      scoreState: {
        ...state.scoreState,
        penaltyPoints: penaltyPoints + newPenalty,
        disqualified,
        disqualificationReason,
      },
    }));
  },

  addNearFall: (points: number) => {
    if (points < 2 || points > 4) return; // only valid near fall values
    set((state) => ({
      scoreState: {
        ...state.scoreState,
        nearFalls: [...state.scoreState.nearFalls, points],
      },
    }));
  },

  setBloodTime: (seconds) =>
    set((state) => ({
      scoreState: {
        ...state.scoreState,
        bloodTimeRemaining: seconds,
      },
    })),

  getTotalScore: () => {
    const {
      takedowns,
      nearFalls,
      reversals,
      escapes,
      penaltyPoints,
    } = get().scoreState;

    const nearFallTotal = nearFalls.reduce((sum, n) => sum + n, 0);

    return (
      takedowns * 3 +
      nearFallTotal +
      reversals * 2 +
      escapes * 1 +
      penaltyPoints
    );
  },
}));

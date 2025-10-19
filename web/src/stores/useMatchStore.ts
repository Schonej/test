// File: web/src/stores/useMatchStore.ts
import { create } from 'zustand';
import type { Match } from '@/types/Match';
import {
  getMatches,
  getMatchById as apiGetMatchById,
  createMatch as apiCreateMatch,
  updateMatch as apiUpdateMatch,
  deleteMatch as apiDeleteMatch,
  getLiveMatches as apiGetLiveMatches,
  scoreMatch as apiScoreMatch,
  completeMatch as apiCompleteMatch,
} from '@/lib/api/matches';
import { getTournamentMatches } from '@/lib/api/tournament/tournaments';

interface MatchStore {
  matches: Match[];
  loading: boolean;
  lastUpdatedMatchId: number | null;

  // setters
  setMatches: (matches: Match[]) => void;
  clearMatches: () => void;
  setLoading: (value: boolean) => void;

  // getters
  getMatchById: (id: number) => Match | undefined;

  // fetchers
  fetchAllMatches: () => Promise<void>;
  fetchMatchById: (id: number) => Promise<void>;
  fetchMatchesByTournamentId: (tournamentId: number) => Promise<void>;
  fetchLiveMatches: () => Promise<void>;

  // mutations
  createMatch: (data: Partial<Match>) => Promise<void>;
  updateMatch: (id: number, updates: Partial<Match>) => Promise<void>;
  deleteMatch: (id: number) => Promise<void>;
  scoreMatch: (id: number, redPoints: number, greenPoints: number) => Promise<void>;
  completeMatch: (id: number) => Promise<void>;
}

export const useMatchStore = create<MatchStore>((set, get) => ({
  matches: [],
  loading: false,
  lastUpdatedMatchId: null,

  // setters
  setMatches: (matches) => set({ matches }),
  clearMatches: () => set({ matches: [] }),
  setLoading: (value) => set({ loading: value }),

  // getter
  getMatchById: (id) => get().matches.find((m) => m.id === id),

  // fetch all matches
  fetchAllMatches: async () => {
    set({ loading: true });
    try {
      const all = await getMatches();
      set({ matches: all });
    } catch (err) {
      console.error('Failed to fetch all matches:', err);
    } finally {
      set({ loading: false });
    }
  },

  // fetch a single match and upsert into state
  fetchMatchById: async (id) => {
    set({ loading: true });
    try {
      const m = await apiGetMatchById(id);
      set((state) => ({
        matches: state.matches.some((x) => x.id === id)
          ? state.matches.map((x) => (x.id === id ? m : x))
          : [...state.matches, m],
        lastUpdatedMatchId: id,
      }));
    } catch (err) {
      console.error(`Failed to fetch match ${id}:`, err);
    } finally {
      set({ loading: false });
    }
  },

  // fetch by tournament
  fetchMatchesByTournamentId: async (tournamentId) => {
    set({ loading: true });
    try {
      const byTour = await getTournamentMatches(tournamentId);
      set({ matches: byTour });
    } catch (err) {
      console.error('Failed to fetch tournament matches:', err);
    } finally {
      set({ loading: false });
    }
  },

  // fetch live
  fetchLiveMatches: async () => {
    set({ loading: true });
    try {
      const live = await apiGetLiveMatches();
      set({ matches: live });
    } catch (err) {
      console.error('Failed to fetch live matches:', err);
    } finally {
      set({ loading: false });
    }
  },

  // create
  createMatch: async (data) => {
    set({ loading: true });
    try {
      const created = await apiCreateMatch(data);
      set((state) => ({
        matches: [...state.matches, created],
        lastUpdatedMatchId: created.id,
      }));
    } catch (err) {
      console.error('Failed to create match:', err);
    } finally {
      set({ loading: false });
    }
  },

  // update
  updateMatch: async (id, updates) => {
    set({ loading: true });
    try {
      const updated = await apiUpdateMatch(id, updates);
      set((state) => ({
        matches: state.matches.map((m) => (m.id === id ? updated : m)),
        lastUpdatedMatchId: id,
      }));
    } catch (err) {
      console.error(`Failed to update match ${id}:`, err);
    } finally {
      set({ loading: false });
    }
  },

  // delete
  deleteMatch: async (id) => {
    set({ loading: true });
    try {
      await apiDeleteMatch(id);
      set((state) => ({
        matches: state.matches.filter((m) => m.id !== id),
      }));
    } catch (err) {
      console.error(`Failed to delete match ${id}:`, err);
    } finally {
      set({ loading: false });
    }
  },

  // score
  scoreMatch: async (id, redPoints, greenPoints) => {
    set({ loading: true });
    try {
      const scored = await apiScoreMatch(id, { redPoints, greenPoints });
      set((state) => ({
        matches: state.matches.map((m) => (m.id === id ? scored : m)),
        lastUpdatedMatchId: id,
      }));
    } catch (err) {
      console.error(`Failed to score match ${id}:`, err);
    } finally {
      set({ loading: false });
    }
  },

  // complete
  completeMatch: async (id) => {
    set({ loading: true });
    try {
      await apiCompleteMatch(id);
      set((state) => ({
        matches: state.matches.map((m) =>
          m.id === id ? { ...m, matchStatus: 'complete' } : m
        ),
        lastUpdatedMatchId: id,
      }));
    } catch (err) {
      console.error(`Failed to complete match ${id}:`, err);
    } finally {
      set({ loading: false });
    }
  },
}));

// File: web/src/stores/useCoachStore.ts
import { create } from 'zustand';
import type { CoachOverview, CoachTournamentGroups } from '@/lib/api/coach';
import {
  getCoachOverview,
  getCoachWrestlers,
  getCoachTournaments,
  updateCoachProfile,
  addMyWrestler,
  removeMyWrestler,
  assignCoachRole,
  getCoachNotifications,
} from '@/lib/api/coach';
import type { Wrestler } from '@/types/Wrestler';
import type { Notification } from '@/types/Notification';

interface CoachStore {
  coachId: number | null;
  teamId: number | null;
  coachProfile: CoachOverview | null;
  followedWrestlerIds: number[];
  myWrestlers: Wrestler[];
  myTournaments: CoachTournamentGroups;
  notifications: Notification[] | null;
  loading: boolean;
  error: string | null;                 // <-- added global error state
  notificationsError: string | null;   // <-- added specific notifications error state

  setCoachInfo: (id: number, teamId: number | null) => void;
  setCoachId: (id: number) => void;
  setFollowedWrestlers: (ids: number[]) => void;
  followWrestler: (id: number) => void;
  unfollowWrestler: (id: number) => void;
  toggleFollow: (id: number) => void;
  isFollowing: (id: number) => boolean;
  clearCoachState: () => void;
  setLoading: (value: boolean) => void;
  setError: (message: string | null) => void;               // <-- setter for error
  setNotificationsError: (message: string | null) => void; // <-- setter for notificationsError

  fetchCoachOverview: () => Promise<void>;
  fetchMyWrestlers: () => Promise<void>;
  fetchMyTournaments: () => Promise<void>;

  updateProfile: (data: Partial<{ email: string; full_name: string; phone_number: string }>) => Promise<void>;
  addWrestlerToTeam: (wrestlerId: number) => Promise<void>;
  removeWrestlerFromTeam: (wrestlerId: number) => Promise<void>;
  assignRole: (coachId: number, role: string) => Promise<void>;
  fetchNotifications: () => Promise<void>;
}

export const useCoachStore = create<CoachStore>((set, get) => ({
  coachId: null,
  teamId: null,
  coachProfile: null,
  followedWrestlerIds: [],
  myWrestlers: [],
  myTournaments: { past: [], upcoming: [], suggested: [] },
  notifications: null,
  loading: false,
  error: null,
  notificationsError: null,

  setCoachInfo: (id, teamId) =>
    set({
      coachId: id,
      teamId,
      coachProfile: null,
      followedWrestlerIds: [],
      myWrestlers: [],
      myTournaments: { past: [], upcoming: [], suggested: [] },
      notifications: null,
      error: null,
      notificationsError: null,
    }),

  setCoachId: (id) => set({ coachId: id }),

  setFollowedWrestlers: (ids) =>
    set({ followedWrestlerIds: Array.from(new Set(ids)) }),

  followWrestler: (id) =>
    set((s) => ({ followedWrestlerIds: Array.from(new Set([...s.followedWrestlerIds, id])) })),

  unfollowWrestler: (id) =>
    set((s) => ({ followedWrestlerIds: s.followedWrestlerIds.filter((w) => w !== id) })),

  toggleFollow: (id) => {
    if (get().isFollowing(id)) get().unfollowWrestler(id);
    else get().followWrestler(id);
  },

  isFollowing: (id) => get().followedWrestlerIds.includes(id),

  clearCoachState: () =>
    set({
      coachId: null,
      teamId: null,
      coachProfile: null,
      followedWrestlerIds: [],
      myWrestlers: [],
      myTournaments: { past: [], upcoming: [], suggested: [] },
      notifications: null,
      error: null,
      notificationsError: null,
    }),

  setLoading: (value) => set({ loading: value }),
  setError: (message) => set({ error: message }),
  setNotificationsError: (message) => set({ notificationsError: message }),

  fetchCoachOverview: async () => {
    set({ loading: true, error: null });
    try {
      const profile = await getCoachOverview();
      set({ coachProfile: profile, coachId: profile.id });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to fetch coach overview:', msg);
      set({ error: msg });
    } finally {
      set({ loading: false });
    }
  },

  fetchMyWrestlers: async () => {
    set({ loading: true, error: null });
    try {
      const wrestlers = await getCoachWrestlers();
      set({ myWrestlers: wrestlers });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to fetch coach wrestlers:', msg);
      set({ error: msg });
    } finally {
      set({ loading: false });
    }
  },

  fetchMyTournaments: async () => {
    set({ loading: true, error: null });
    try {
      const tournaments = await getCoachTournaments();
      set({ myTournaments: tournaments });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to fetch coach tournaments:', msg);
      set({ error: msg });
    } finally {
      set({ loading: false });
    }
  },

  updateProfile: async (data) => {
    set({ loading: true, error: null });
    try {
      await updateCoachProfile(data);
      await get().fetchCoachOverview();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to update coach profile:', msg);
      set({ error: msg });
    } finally {
      set({ loading: false });
    }
  },

  addWrestlerToTeam: async (wrestlerId) => {
    set({ loading: true, error: null });
    try {
      const w = await addMyWrestler(wrestlerId);
      set((s) => ({ myWrestlers: [...s.myWrestlers, w] }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to add wrestler:', msg);
      set({ error: msg });
    } finally {
      set({ loading: false });
    }
  },

  removeWrestlerFromTeam: async (wrestlerId) => {
    set({ loading: true, error: null });
    try {
      await removeMyWrestler(wrestlerId);
      set((s) => ({ myWrestlers: s.myWrestlers.filter((w) => w.id !== wrestlerId) }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to remove wrestler:', msg);
      set({ error: msg });
    } finally {
      set({ loading: false });
    }
  },

  assignRole: async (coachId, role) => {
    set({ loading: true, error: null });
    try {
      await assignCoachRole(coachId, role);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to assign role:', msg);
      set({ error: msg });
    } finally {
      set({ loading: false });
    }
  },

  fetchNotifications: async () => {
    set({ loading: true, notificationsError: null });
    try {
      const notes = await getCoachNotifications();
      set({ notifications: notes });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to fetch notifications:', msg);
      set({ notificationsError: msg });
    } finally {
      set({ loading: false });
    }
  },
}));

// File: web/src/lib/store/useAdminStore.ts
import { create } from 'zustand';
import type {
  DashboardStats,
  UserCount,
  RoleAssignment,
  SystemLogsResponse,
} from '@/lib/api/admin/admin';
import {
  getUserStats,
  getDashboardStats,
  getRoleAssignments,
  getSystemLogs,
} from '@/lib/api/admin/admin';

interface AdminState {
  userCounts: UserCount[] | null;
  dashboard: DashboardStats | null;
  roleAssignments: RoleAssignment[] | null;
  systemLogs: SystemLogsResponse | null;
  loading: boolean;
  error: string | null;

  fetchUserCounts: (testOnly?: boolean) => Promise<void>;
  fetchDashboard: () => Promise<void>;
  fetchRoleAssignments: (tournamentId?: number) => Promise<void>;
  fetchSystemLogs: (filters?: { type?: string; limit?: number }) => Promise<void>;
}

export const useAdminStore = create<AdminState>((set) => ({
  userCounts: null,
  dashboard: null,
  roleAssignments: null,
  systemLogs: null,
  loading: false,
  error: null,

  fetchUserCounts: async (testOnly) => {
    set({ loading: true, error: null });
    try {
      const data = await getUserStats(testOnly);
      set({ userCounts: data });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchDashboard: async () => {
    set({ loading: true, error: null });
    try {
      const data = await getDashboardStats();
      set({ dashboard: data });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchRoleAssignments: async (tournamentId) => {
    set({ loading: true, error: null });
    try {
      const data = await getRoleAssignments(tournamentId);
      set({ roleAssignments: data });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  fetchSystemLogs: async (filters) => {
    set({ loading: true, error: null });
    try {
      const data = await getSystemLogs(filters);
      set({ systemLogs: data });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred';
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },
}));

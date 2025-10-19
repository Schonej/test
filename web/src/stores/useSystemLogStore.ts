// File: web/src/stores/useSystemLogStore.ts
import { create } from 'zustand';
import { getSystemLogs, type SystemLog } from '@/lib/api/admin/logs';

interface SystemLogStore {
  logs: SystemLog[];
  loading: boolean;
  fetchLogs: () => Promise<void>;
  clearLogs: () => void;
}

export const useSystemLogStore = create<SystemLogStore>((set) => ({
  logs: [],
  loading: false,

  fetchLogs: async () => {
    set({ loading: true });
    try {
      const logs = await getSystemLogs();
      set({ logs });
    } catch (err) {
      console.error('Failed to fetch system logs:', err);
    } finally {
      set({ loading: false });
    }
  },

  clearLogs: () => set({ logs: [] }),
}));

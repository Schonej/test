// File: /stores/useUiStore.ts
import { create } from 'zustand';

type UiStore = {
  activeModal: string | null;
  setActiveModal: (modal: string | null) => void;
  isModalOpen: (modal: string) => boolean;

  alertMessage: string | null;
  showAlert: (message: string, duration?: number) => void;
  clearAlert: () => void;

  activeTab: string | null;
  setActiveTab: (tab: string) => void;
};

export const useUiStore = create<UiStore>((set, get) => ({
  activeModal: null,
  setActiveModal: (modal) => set({ activeModal: modal }),
  isModalOpen: (modal) => get().activeModal === modal,

  alertMessage: null,
  showAlert: (message, duration = 5000) => {
    set({ alertMessage: message });
    setTimeout(() => set({ alertMessage: null }), duration);
  },
  clearAlert: () => set({ alertMessage: null }),

  activeTab: null,
  setActiveTab: (tab) => set({ activeTab: tab }),
}));

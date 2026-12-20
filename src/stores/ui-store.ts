import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface UiState {
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  toggleSidebar: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
}

/** Ephemeral UI chrome state. Only `sidebarCollapsed` is persisted. */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      commandPaletteOpen: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
    }),
    {
      name: "convertx.ui",
      version: 1,
      // Throws during static pre-render (no window); zustand then skips storage.
      storage: createJSONStorage(() => window.localStorage),
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }),
      // Rehydrated by AppShell after mount so the first client render matches
      // the statically exported HTML.
      skipHydration: true,
    },
  ),
);

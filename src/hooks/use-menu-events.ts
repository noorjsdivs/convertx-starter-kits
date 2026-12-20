import { listen } from "@tauri-apps/api/event";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import { useAddFiles } from "@/features/files/use-add-files";
import { isDesktop } from "@/services/ipc";
import { type ThemeChoice, changeTheme, toggleTheme } from "@/lib/theme-transition";
import { useFileStore } from "@/stores/file-store";
import { useUiStore } from "@/stores/ui-store";

/** Event emitted by the native menu bar (src-tauri/src/menu.rs). */
export const MENU_EVENT = "convertx://menu";

/**
 * Performs native menu actions. Ids: `nav:<route>`, `theme:<name>` (dark,
 * light, system or toggle),
 * `add-files`, `add-folder`, `clear-files`, `toggle-sidebar`,
 * `command-palette`.
 */
export function runMenuAction(
  id: string,
  deps: {
    navigate: (route: string) => void;
    setTheme: (theme: string) => void;
    addFiles: () => void;
    addFolder: () => void;
  },
): boolean {
  if (id.startsWith("nav:")) {
    deps.navigate(id.slice(4));
    return true;
  }
  if (id.startsWith("theme:")) {
    deps.setTheme(id.slice(6));
    return true;
  }
  switch (id) {
    case "add-files":
      deps.addFiles();
      return true;
    case "add-folder":
      deps.addFolder();
      return true;
    case "clear-files":
      useFileStore.getState().clear();
      return true;
    case "toggle-sidebar":
      useUiStore.getState().toggleSidebar();
      return true;
    case "command-palette":
      useUiStore.getState().setCommandPaletteOpen(!useUiStore.getState().commandPaletteOpen);
      return true;
    default:
      return false;
  }
}

/** Subscribes once to native menu events (cleaned up on unmount). */
export function useMenuEvents() {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { addFromPicker, addFolderFromPicker } = useAddFiles();
  const deps = useRef({ router, setTheme, addFromPicker, addFolderFromPicker });
  useEffect(() => {
    deps.current = { router, setTheme, addFromPicker, addFolderFromPicker };
  });

  useEffect(() => {
    if (!isDesktop()) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void listen<string>(MENU_EVENT, ({ payload }) => {
      const d = deps.current;
      runMenuAction(payload, {
        navigate: (route) => d.router.push(route),
        // Same circular reveal as the top-bar button.
        setTheme: (theme) =>
          theme === "toggle"
            ? toggleTheme(d.setTheme)
            : changeTheme(theme as ThemeChoice, d.setTheme),
        addFiles: () => void d.addFromPicker(),
        addFolder: () => void d.addFolderFromPicker(),
      });
    }).then((fn) => {
      if (disposed) fn();
      else unlisten = fn;
    });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);
}

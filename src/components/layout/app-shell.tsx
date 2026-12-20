"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { type ReactNode, useEffect } from "react";

import { useAddFiles } from "@/features/files/use-add-files";
import { useDesktopFileDrop } from "@/hooks/use-desktop-file-drop";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useMenuEvents } from "@/hooks/use-menu-events";
import { useIsDesktop, useIsMac } from "@/hooks/use-platform";
import { toggleTheme } from "@/lib/theme-transition";
import { useUiStore } from "@/stores/ui-store";

import { CommandPalette } from "./command-palette";
import { DropOverlay } from "./drop-overlay";
import { Sidebar } from "./sidebar";
import { StatusBar } from "./status-bar";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const desktop = useIsDesktop();
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const setPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const { setTheme } = useTheme();
  const { add, addFromPicker } = useAddFiles();

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);

  useMenuEvents();
  // On macOS the native menu bar owns these shortcuts (and shows them);
  // elsewhere the web layer handles them. Never both, so nothing fires twice.
  const isMac = useIsMac();
  const nativeMenu = desktop && isMac;

  // Dropped files join the shared workspace on the Overview.
  const drag = useDesktopFileDrop((paths) => {
    void add(paths);
    if (pathname !== "/") router.push("/");
  });

  useHotkeys(
    nativeMenu
      ? []
      : [
          {
            key: "k",
            mod: true,
            allowInInput: true,
            handler: () => setPaletteOpen(!useUiStore.getState().commandPaletteOpen),
          },
          { key: "b", mod: true, handler: toggleSidebar },
          { key: "l", mod: true, shift: true, handler: () => toggleTheme(setTheme) },
          { key: ",", mod: true, handler: () => router.push("/settings/") },
          { key: "1", mod: true, handler: () => router.push("/") },
          {
            key: "o",
            mod: true,
            handler: () => {
              if (desktop) void addFromPicker();
            },
          },
        ],
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-1.5 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Topbar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto outline-none">
          {/* Keyed by route: each page enters with a short fade-and-rise (CSS only). */}
          <div key={pathname} className="min-h-full animate-page-in">
            {children}
          </div>
        </main>
      </div>
      <StatusBar />
      <CommandPalette />
      <DropOverlay drag={drag} />
    </div>
  );
}

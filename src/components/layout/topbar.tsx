"use client";

import { PanelLeft, Search } from "lucide-react";

import { LogoMark } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsDesktop, useIsMac, useModKey } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

import { ThemeToggle } from "./theme-toggle";

/**
 * Top bar. On macOS the native title bar is transparent (`titleBarStyle:
 * Overlay`), so this bar doubles as the window drag region and leaves room for
 * the native traffic-light controls. Windows and Linux keep their native
 * title bars and window controls untouched.
 */
export function Topbar() {
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const openPalette = useUiStore((s) => s.setCommandPaletteOpen);
  const mod = useModKey();
  const isMac = useIsMac();
  const desktop = useIsDesktop();
  const macDesktop = isMac && desktop;

  return (
    <header
      data-tauri-drag-region
      className="flex h-11 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar pr-2"
    >
      <div
        data-tauri-drag-region
        className={cn("flex items-center gap-1.5 pl-2", macDesktop && "pl-[78px]")}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
            >
              <PanelLeft />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Toggle sidebar <Kbd className="ml-1">{mod} B</Kbd>
          </TooltipContent>
        </Tooltip>
        <div data-tauri-drag-region className="flex items-center gap-2 pl-1">
          <LogoMark className="pointer-events-none size-[18px]" />
          <span data-tauri-drag-region className="text-[13px] font-semibold tracking-tight">
            ConvertX
          </span>
        </div>
      </div>

      <div data-tauri-drag-region className="flex flex-1 justify-center px-4">
        <button
          type="button"
          onClick={() => openPalette(true)}
          className="flex h-7 w-full max-w-[380px] items-center gap-2 rounded-md border border-border bg-background/60 px-2.5 text-xs text-subtle-foreground transition-colors hover:border-border-strong hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Search className="size-3.5" aria-hidden />
          <span>Search pages and actions…</span>
          <Kbd className="ml-auto">{mod} K</Kbd>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <ThemeToggle />
      </div>
    </header>
  );
}

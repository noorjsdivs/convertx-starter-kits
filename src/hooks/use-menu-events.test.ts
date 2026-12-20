import { beforeEach, describe, expect, it, vi } from "vitest";

import { useUiStore } from "@/stores/ui-store";

import { runMenuAction } from "./use-menu-events";

const deps = () => ({
  navigate: vi.fn(),
  setTheme: vi.fn(),
  addFiles: vi.fn(),
  addFolder: vi.fn(),
});

beforeEach(() => useUiStore.setState({ sidebarCollapsed: false, commandPaletteOpen: false }));

describe("runMenuAction", () => {
  it("navigates, including query strings and anchors", () => {
    const d = deps();
    expect(runMenuAction("nav:/settings/?tab=dependencies", d)).toBe(true);
    expect(runMenuAction("nav:/about/#shortcuts", d)).toBe(true);
    expect(d.navigate.mock.calls).toEqual([["/settings/?tab=dependencies"], ["/about/#shortcuts"]]);
  });

  it("switches theme and runs file actions", () => {
    const d = deps();
    runMenuAction("theme:light", d);
    expect(d.setTheme).toHaveBeenCalledWith("light");
    runMenuAction("add-files", d);
    runMenuAction("add-folder", d);
    expect(d.addFiles).toHaveBeenCalledOnce();
    expect(d.addFolder).toHaveBeenCalledOnce();
  });

  it("toggles UI chrome and ignores unknown ids", () => {
    const d = deps();
    runMenuAction("toggle-sidebar", d);
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);
    runMenuAction("command-palette", d);
    expect(useUiStore.getState().commandPaletteOpen).toBe(true);
    expect(runMenuAction("bogus", d)).toBe(false);
  });
});

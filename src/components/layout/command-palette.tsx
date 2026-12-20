"use client";

import { FilePlus2, FolderPlus, PanelLeft, SunMoon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { useAddFiles } from "@/features/files/use-add-files";
import { useIsDesktop, useModKey } from "@/hooks/use-platform";
import { useUiStore } from "@/stores/ui-store";

import { NAV_SECTIONS } from "./nav-config";
import { changeTheme, toggleTheme } from "@/lib/theme-transition";

import { THEME_OPTIONS } from "./theme-toggle";

const PAGES = NAV_SECTIONS.flatMap((s) => s.items);

export function CommandPalette() {
  const open = useUiStore((s) => s.commandPaletteOpen);
  const setOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const router = useRouter();
  const { setTheme } = useTheme();
  const { addFromPicker, addFolderFromPicker } = useAddFiles();
  const desktop = useIsDesktop();
  const mod = useModKey();

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Command palette"
      description="Search pages and actions"
      showCloseButton={false}
    >
      <CommandInput placeholder="Search pages and actions…" />
      <CommandList className="max-h-[380px]">
        <CommandEmpty>No matching commands.</CommandEmpty>

        <CommandGroup heading="Actions">
          {desktop && (
            <>
              <CommandItem onSelect={() => run(() => void addFromPicker())}>
                <FilePlus2 />
                Add files…
                <CommandShortcut>{mod} O</CommandShortcut>
              </CommandItem>
              <CommandItem onSelect={() => run(() => void addFolderFromPicker())}>
                <FolderPlus />
                Add folder…
              </CommandItem>
            </>
          )}
          <CommandItem onSelect={() => run(toggleSidebar)}>
            <PanelLeft />
            Toggle sidebar
            <CommandShortcut>{mod} B</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandGroup heading="Go to">
          {PAGES.map((page) => (
            <CommandItem
              key={page.href}
              value={page.label}
              keywords={["page", "go to"]}
              onSelect={() => run(() => router.push(page.href))}
            >
              <page.icon />
              {page.label}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Theme">
          <CommandItem
            value="Toggle dark and light theme"
            keywords={["theme", "appearance", "dark", "light", "switch"]}
            onSelect={() => run(() => toggleTheme(setTheme))}
          >
            <SunMoon />
            Toggle dark and light theme
          </CommandItem>
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <CommandItem
              key={value}
              value={`Use ${label.toLowerCase()} theme`}
              keywords={["theme", "appearance", label]}
              onSelect={() => run(() => changeTheme(value, setTheme))}
            >
              <Icon />
              Use {label.toLowerCase()} theme
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

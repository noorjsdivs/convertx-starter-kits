"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toggleTheme } from "@/lib/theme-transition";
import { cn } from "@/lib/utils";

export const THEME_OPTIONS = [
  { value: "dark", label: "Dark", icon: Moon },
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
] as const;

/**
 * One-click theme switch. The window changes theme with a circular reveal
 * from its centre, and the glyph turns a half circle at the same time.
 *
 * - The glyph is a ring with one filled half: the filled half points right in
 *   dark mode and left in light mode.
 * - Its rotation is pure CSS keyed on the `light` class, so pre-rendered HTML
 *   always matches and nothing flickers on load.
 * - "Match system" stays available in Settings, the ⌘K palette and the View
 *   menu.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { setTheme } = useTheme();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="Switch between dark and light theme"
          onClick={() => toggleTheme(setTheme)}
          className={cn(
            "group relative flex size-7 items-center justify-center rounded-full text-foreground outline-none",
            "transition-[background-color,box-shadow,scale] duration-200 ease-(--ease-snappy) hover:bg-accent hover:shadow-raised active:scale-90",
            "focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
            <g className="origin-center transition-transform duration-700 ease-(--ease-spring) motion-reduce:transition-none light:rotate-180">
              {/* Filled half (right) and a faint empty half (left). */}
              <path d="M12 6.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" />
              <path d="M12 6.5a5.5 5.5 0 0 0 0 11Z" fill="currentColor" opacity="0.18" />
            </g>
          </svg>
        </button>
      </TooltipTrigger>
      <TooltipContent>Toggle theme</TooltipContent>
    </Tooltip>
  );
}

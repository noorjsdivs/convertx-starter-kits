"use client";

import { Check } from "lucide-react";
import { useTheme } from "next-themes";

import { SectionHeading } from "@/components/common/page-header";
import { THEME_OPTIONS } from "@/components/layout/theme-toggle";
import { changeTheme } from "@/lib/theme-transition";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

/** Miniature app preview rendered with the target theme's tokens. */
function ThemePreview({ theme }: { theme: "dark" | "light" }) {
  return (
    <div
      className={cn(
        theme,
        "flex h-16 overflow-hidden rounded-md border border-border bg-background",
      )}
    >
      <div className="w-1/4 border-r border-sidebar-border bg-sidebar p-1.5">
        <div className="mb-1 h-1.5 w-full rounded-full bg-sidebar-accent" />
        <div className="h-1.5 w-2/3 rounded-full bg-border" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <div className="h-1.5 w-1/2 rounded-full bg-foreground/70" />
        <div className="h-5 rounded-sm border border-dashed border-border-strong bg-surface" />
        <div className="h-1.5 w-1/4 rounded-full bg-primary" />
      </div>
    </div>
  );
}

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const current = mounted ? (theme ?? "dark") : undefined;

  return (
    <section aria-labelledby="theme-heading">
      <SectionHeading>
        <span id="theme-heading">Theme</span>
      </SectionHeading>
      <div
        role="radiogroup"
        aria-labelledby="theme-heading"
        className="grid max-w-xl grid-cols-3 gap-3"
      >
        {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
          const checked = current === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => changeTheme(value, setTheme)}
              className={cn(
                "flex flex-col gap-2 rounded-lg border bg-surface p-2 text-left transition-colors outline-none hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring",
                checked ? "border-brand ring-1 ring-brand" : "border-border",
              )}
            >
              {value === "system" ? (
                <div className="grid grid-cols-2 gap-1">
                  <ThemePreview theme="dark" />
                  <ThemePreview theme="light" />
                </div>
              ) : (
                <ThemePreview theme={value} />
              )}
              <span className="flex items-center gap-1.5 px-0.5 text-xs font-medium">
                <Icon className="size-3.5 text-muted-foreground" aria-hidden />
                {label}
                {checked && (
                  <Check className="ml-auto size-3.5 text-brand-foreground" aria-hidden />
                )}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Animations follow your operating system’s reduced-motion setting.
      </p>
    </section>
  );
}

"use client";

import { Progress as ProgressPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Progress bar.
 *
 * - `active`: work is running. A light sheen travels along the filled part.
 *   Before the first progress report (value 0), it shows an indeterminate
 *   sweep, so a job that is just starting never looks frozen.
 * - Width changes ease out (transform only, so it stays on the compositor).
 */
function Progress({
  className,
  value,
  tone = "brand",
  active = false,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  tone?: "brand" | "success" | "destructive" | "muted";
  active?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, value ?? 0));
  const indeterminate = active && pct === 0;
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={indeterminate ? null : pct}
      className={cn("relative h-1 w-full overflow-hidden rounded-full bg-muted", className)}
      {...props}
    >
      {indeterminate ? (
        <div className="absolute inset-y-0 left-0 w-2/5 animate-indeterminate rounded-full bg-brand" />
      ) : (
        <ProgressPrimitive.Indicator
          className={cn(
            "relative h-full w-full flex-1 overflow-hidden rounded-full transition-[transform,background-color] duration-500 ease-(--ease-snappy)",
            tone === "brand" && "bg-brand",
            tone === "success" && "bg-success",
            tone === "destructive" && "bg-destructive",
            tone === "muted" && "bg-subtle-foreground",
          )}
          style={{ transform: `translateX(-${100 - pct}%)` }}
        >
          {active && (
            <span className="absolute inset-y-0 left-0 w-1/3 animate-sheen bg-linear-to-r from-transparent via-white/45 to-transparent" />
          )}
        </ProgressPrimitive.Indicator>
      )}
    </ProgressPrimitive.Root>
  );
}

export { Progress };

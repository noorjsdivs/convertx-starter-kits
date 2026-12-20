"use client";

import { ToggleGroup } from "radix-ui";

import { cn } from "@/lib/utils";

import { SlidingIndicator } from "./sliding-indicator";

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
  title?: string;
}

/** Single-choice segmented control (keyboard accessible via radix ToggleGroup). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  "aria-label": ariaLabel,
  size = "default",
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentOption<T>[];
  className?: string;
  "aria-label": string;
  size?: "default" | "sm";
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      aria-label={ariaLabel}
      onValueChange={(v) => {
        if (v) onChange(v as T);
      }}
      className={cn(
        "relative inline-flex w-full rounded-md border border-border bg-muted p-0.5 shadow-inset",
        className,
      )}
    >
      <SlidingIndicator
        selector='[data-state="on"]'
        className="rounded-[5px] bg-segment shadow-raised"
      />
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          title={option.title}
          className={cn(
            "relative z-[1] flex-1 rounded-[5px] px-2 text-xs font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 data-[state=on]:text-foreground",
            size === "sm" ? "h-6" : "h-7",
          )}
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

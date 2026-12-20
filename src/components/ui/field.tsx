import * as React from "react";

import { cn } from "@/lib/utils";

/** Labelled form row used throughout option panels. */
export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
  trailing,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
          {label}
        </label>
        {trailing && <span className="font-mono text-2xs text-subtle-foreground">{trailing}</span>}
      </div>
      {children}
      {hint && <p className="text-2xs leading-relaxed text-subtle-foreground">{hint}</p>}
    </div>
  );
}

/** A switch row: label + description on the left, control on the right. */
export function ToggleRow({
  label,
  description,
  children,
}: {
  label: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[13px] leading-tight">{label}</p>
        {description && (
          <p className="mt-0.5 text-2xs leading-relaxed text-subtle-foreground">{description}</p>
        )}
      </div>
      <div className="shrink-0 pt-0.5">{children}</div>
    </div>
  );
}

/** Titled group inside the options column. */
export function OptionSection({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
      <div className="flex items-center justify-between">
        <h3 className="text-2xs font-semibold tracking-wider text-subtle-foreground uppercase">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Numeric input that commits integers/floats and tolerates empty values. */
export function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
  placeholder,
  id,
  suffix,
  className,
  allowEmpty = false,
  "aria-label": ariaLabel,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  id?: string;
  suffix?: string;
  className?: string;
  allowEmpty?: boolean;
  "aria-label"?: string;
}) {
  const [draft, setDraft] = React.useState(value === null ? "" : String(value));
  const [focused, setFocused] = React.useState(false);
  const shown = focused ? draft : value === null ? "" : String(value);
  const commit = (raw: string) => {
    if (raw.trim() === "") {
      if (allowEmpty) onChange(null);
      return;
    }
    let n = Number(raw);
    if (!Number.isFinite(n)) return;
    if (min !== undefined) n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    onChange(n);
  };
  return (
    <div className={cn("relative", className)}>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        aria-label={ariaLabel}
        className="h-8 w-full min-w-0 rounded-md border border-input bg-surface px-2.5 font-mono text-[13px] shadow-xs outline-none placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-inner-spin-button]:appearance-none"
        value={shown}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        onFocus={() => {
          setDraft(value === null ? "" : String(value));
          setFocused(true);
        }}
        onChange={(e) => {
          setDraft(e.target.value);
          commit(e.target.value);
        }}
        onBlur={() => setFocused(false)}
      />
      {suffix && (
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-2xs text-subtle-foreground">
          {suffix}
        </span>
      )}
    </div>
  );
}

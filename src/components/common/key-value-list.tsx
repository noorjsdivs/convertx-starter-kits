import type { ReactNode } from "react";

export function KeyValueList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-border rounded-lg border border-border bg-surface shadow-card">
      {items.map(({ label, value }) => (
        <div key={label} className="grid grid-cols-[180px_1fr] items-baseline gap-4 px-3.5 py-2.5">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd data-selectable className="min-w-0 font-mono text-xs break-words">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

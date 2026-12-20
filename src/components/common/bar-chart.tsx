import { cn } from "@/lib/utils";

export interface BarDatum {
  label: string;
  value: number;
  /** Optional second series drawn stacked on top (e.g. failures). */
  secondary?: number;
}

/**
 * Minimal, theme-aware SVG column chart. Values are drawn from real data
 * only; an accessible table mirrors the bars for screen readers.
 */
export function ColumnChart({
  data,
  height = 120,
  format = (v) => String(v),
  primaryLabel,
  secondaryLabel,
  className,
}: {
  data: BarDatum[];
  height?: number;
  format?: (value: number) => string;
  primaryLabel: string;
  secondaryLabel?: string;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value + (d.secondary ?? 0)));
  const barWidth = 100 / Math.max(1, data.length);
  return (
    <figure className={cn("flex flex-col gap-1", className)}>
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height }}
        role="img"
        aria-label={`${primaryLabel} chart`}
      >
        {data.map((d, i) => {
          const h1 = (d.value / max) * (height - 2);
          const h2 = ((d.secondary ?? 0) / max) * (height - 2);
          const x = i * barWidth + barWidth * 0.15;
          const w = barWidth * 0.7;
          return (
            <g key={d.label}>
              <title>
                {d.label}: {format(d.value)}
                {d.secondary ? ` · ${secondaryLabel ?? ""} ${format(d.secondary)}` : ""}
              </title>
              <rect x={x} y={height - h1} width={w} height={h1} rx={0.6} className="fill-brand" />
              {h2 > 0 && (
                <rect
                  x={x}
                  y={height - h1 - h2}
                  width={w}
                  height={h2}
                  rx={0.6}
                  className="fill-destructive/80"
                />
              )}
            </g>
          );
        })}
      </svg>
      {data.length > 1 && (
        <figcaption className="flex justify-between font-mono text-2xs text-subtle-foreground">
          <span>{data[0]?.label}</span>
          <span>{data[data.length - 1]?.label}</span>
        </figcaption>
      )}
      <table className="sr-only">
        <caption>{primaryLabel}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{format(d.value)}</td>
              {secondaryLabel && <td>{format(d.secondary ?? 0)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Horizontal labelled bars (rankings). */
export function BarList({
  data,
  format = (v) => String(v),
}: {
  data: BarDatum[];
  format?: (value: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="flex flex-col gap-1.5">
      {data.map((d) => (
        <li key={d.label} className="flex items-center gap-2 text-xs">
          <span className="w-32 shrink-0 truncate text-muted-foreground">{d.label}</span>
          <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-brand"
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </span>
          <span className="w-14 shrink-0 text-right font-mono text-2xs">{format(d.value)}</span>
        </li>
      ))}
    </ul>
  );
}

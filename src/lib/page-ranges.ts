/**
 * Client-side mirror of `convertx_pdf::parse_page_ranges` for instant
 * feedback. Rust re-validates every request against the real page count.
 * Syntax: "1-3, 5, 8-" (1-based, open-ended ranges allowed).
 */
export type PageRangeResult =
  { ok: true; ranges: [number, number][]; pages: number } | { ok: false; error: string };

export function parsePageRanges(spec: string, pageCount?: number): PageRangeResult {
  const parts = spec
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return { ok: false, error: "Enter at least one page or range." };
  const ranges: [number, number][] = [];
  for (const part of parts) {
    const m = /^(\d+)\s*(?:-\s*(\d*))?$/.exec(part);
    if (!m) return { ok: false, error: `“${part}” is not a page or range.` };
    const start = Number(m[1]);
    const openEnded = m[2] === "";
    const end = m[2] === undefined ? start : openEnded ? (pageCount ?? Infinity) : Number(m[2]);
    if (start < 1) return { ok: false, error: "Pages start at 1." };
    if (end < start) return { ok: false, error: `“${part}” ends before it starts.` };
    if (pageCount !== undefined && start > pageCount)
      return { ok: false, error: `Page ${start} is beyond the last page (${pageCount}).` };
    if (pageCount !== undefined && end > pageCount)
      return { ok: false, error: `Page ${end} is beyond the last page (${pageCount}).` };
    ranges.push([start, end]);
  }
  const pages = ranges.reduce((n, [a, b]) => n + (Number.isFinite(b) ? b - a + 1 : 0), 0);
  return { ok: true, ranges, pages };
}

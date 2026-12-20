import { describe, expect, it } from "vitest";

import { parsePageRanges } from "./page-ranges";

describe("parsePageRanges", () => {
  it("accepts pages, ranges and open-ended ranges", () => {
    expect(parsePageRanges("1-3, 5", 10)).toEqual({
      ok: true,
      ranges: [
        [1, 3],
        [5, 5],
      ],
      pages: 4,
    });
    expect(parsePageRanges("8-", 10)).toEqual({ ok: true, ranges: [[8, 10]], pages: 3 });
  });

  it("rejects invalid input with a reason", () => {
    for (const bad of ["", "0", "4-2", "a", "1-3-5"]) {
      expect(parsePageRanges(bad, 10).ok).toBe(false);
    }
    const beyond = parsePageRanges("12", 10);
    expect(beyond.ok).toBe(false);
    if (!beyond.ok) expect(beyond.error).toContain("beyond");
  });
});

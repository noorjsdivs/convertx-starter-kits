import { describe, expect, it } from "vitest";

import { formatBytes, formatMemory, formatRelativeTime } from "./units";

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [999, "999 B"],
    [1_000, "1.0 KB"],
    [1_536_000, "1.5 MB"],
    [250_000_000, "250 MB"],
    [3_200_000_000_000, "3.2 TB"],
  ])("formats %d as %s", (input, expected) => {
    expect(formatBytes(input)).toBe(expected);
  });

  it("guards against invalid input", () => {
    expect(formatBytes(-1)).toBe("—");
    expect(formatBytes(Number.NaN)).toBe("—");
  });
});

describe("formatMemory", () => {
  it("uses binary units", () => {
    expect(formatMemory(48 * 1024 ** 3)).toBe("48 GB");
    expect(formatMemory(8 * 1024 ** 3)).toBe("8.0 GB");
    expect(formatMemory(0)).toBe("—");
  });
});

describe("formatRelativeTime", () => {
  const now = Date.UTC(2026, 0, 10, 12);
  it("picks a sensible unit", () => {
    expect(formatRelativeTime(now - 30_000, now)).toMatch(/30 seconds ago/);
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toMatch(/3 hours ago/);
    expect(formatRelativeTime(now - 2 * 86_400_000, now)).toMatch(/2 days ago/);
  });
});

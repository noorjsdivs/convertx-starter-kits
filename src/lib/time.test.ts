import { describe, expect, it } from "vitest";

import { formatDuration, formatTimestamp, parseTimestamp } from "./time";

describe("time helpers", () => {
  it("formats timestamps", () => {
    expect(formatTimestamp(65)).toBe("1:05");
    expect(formatTimestamp(3723)).toBe("1:02:03");
    expect(formatTimestamp(null)).toBe("—");
  });

  it("formats durations at every scale", () => {
    expect(formatDuration(850)).toBe("850 ms");
    expect(formatDuration(4_200)).toBe("4.2 s");
    expect(formatDuration(185_000)).toBe("3 min 05 s");
    expect(formatDuration(3_720_000)).toBe("1 h 02 min");
  });

  it("parses timestamps and rejects garbage", () => {
    expect(parseTimestamp("1:23")).toBe(83);
    expect(parseTimestamp("1:02:03")).toBe(3723);
    expect(parseTimestamp("12.5")).toBe(12.5);
    expect(parseTimestamp("")).toBeNull();
    expect(parseTimestamp("a:b")).toBeNull();
    expect(parseTimestamp("1:2:3:4")).toBeNull();
  });
});

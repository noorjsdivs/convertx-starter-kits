import { describe, expect, it } from "vitest";

import { describeAddResult } from "./use-add-files";

describe("describeAddResult", () => {
  it("summarizes a clean add", () => {
    expect(describeAddResult({ added: 1, duplicates: 0, failed: 0, truncated: false })).toEqual({
      title: "Added 1 file",
    });
  });

  it("explains duplicates, failures and truncation", () => {
    const { title, description } = describeAddResult({
      added: 3,
      duplicates: 2,
      failed: 1,
      truncated: true,
    });
    expect(title).toBe("Added 3 files");
    expect(description).toContain("2 files already in the list");
    expect(description).toContain("1 item could not be read");
    expect(description).toContain("2,000-file limit");
  });

  it("reports when nothing new was added", () => {
    expect(describeAddResult({ added: 0, duplicates: 2, failed: 0, truncated: false }).title).toBe(
      "No new files were added",
    );
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { FileInspection, InspectionReport } from "@/types";

const files = vi.hoisted(() => ({
  inspectFiles: vi.fn<(paths: string[]) => Promise<InspectionReport>>(),
}));
vi.mock("@/services/files", () => files);

import { entryName, useFileStore } from "./file-store";

function inspection(path: string, overrides: Partial<FileInspection> = {}): FileInspection {
  return {
    path,
    fileName: path.split("/").pop() ?? path,
    extension: "png",
    sizeBytes: 100,
    modifiedAtMs: null,
    format: "png",
    mediaKind: "image",
    mimeType: "image/png",
    detection: "content",
    extensionMismatch: false,
    ...overrides,
  };
}

beforeEach(() => {
  useFileStore.setState({ entries: [], selected: new Set(), inspecting: false });
  files.inspectFiles.mockReset();
});

describe("file store", () => {
  it("adds inspected files and per-file errors, de-duplicating by path", async () => {
    files.inspectFiles.mockResolvedValueOnce({
      truncated: false,
      items: [
        { status: "ok", file: inspection("/a.png") },
        {
          status: "error",
          path: "/missing.png",
          error: { code: "FILE_NOT_FOUND", message: "gone" },
        },
      ],
    });
    const first = await useFileStore.getState().addPaths(["/a.png", "/missing.png"]);
    expect(first).toEqual({ added: 1, duplicates: 0, failed: 1, truncated: false });

    files.inspectFiles.mockResolvedValueOnce({
      truncated: true,
      items: [
        { status: "ok", file: inspection("/a.png") },
        { status: "ok", file: inspection("/b.png") },
      ],
    });
    const second = await useFileStore.getState().addPaths(["/a.png", "/b.png"]);
    expect(second).toEqual({ added: 1, duplicates: 1, failed: 0, truncated: true });

    const { entries, inspecting } = useFileStore.getState();
    expect(entries.map((e) => e.id)).toEqual(["/a.png", "/missing.png", "/b.png"]);
    expect(entries.map(entryName)).toEqual(["a.png", "missing.png", "b.png"]);
    expect(inspecting).toBe(false);
  });

  it("does not call Rust for an empty selection", async () => {
    await useFileStore.getState().addPaths([]);
    expect(files.inspectFiles).not.toHaveBeenCalled();
  });

  it("resets the inspecting flag and rethrows a normalized error on failure", async () => {
    files.inspectFiles.mockRejectedValueOnce(new Error("bridge down"));
    await expect(useFileStore.getState().addPaths(["/a.png"])).rejects.toEqual({
      code: "INTERNAL",
      message: "bridge down",
    });
    expect(useFileStore.getState().inspecting).toBe(false);
  });

  it("supports select all, remove selected and clear", async () => {
    files.inspectFiles.mockResolvedValueOnce({
      truncated: false,
      items: ["/a.png", "/b.png", "/c.png"].map((p) => ({
        status: "ok" as const,
        file: inspection(p),
      })),
    });
    const store = useFileStore.getState();
    await store.addPaths(["/x"]);

    store.toggleSelected("/b.png");
    expect([...useFileStore.getState().selected]).toEqual(["/b.png"]);
    store.removeSelected();
    expect(useFileStore.getState().entries.map((e) => e.id)).toEqual(["/a.png", "/c.png"]);
    expect(useFileStore.getState().selected.size).toBe(0);

    store.setAllSelected(true);
    expect(useFileStore.getState().selected.size).toBe(2);
    store.clear();
    expect(useFileStore.getState().entries).toEqual([]);
    expect(useFileStore.getState().selected.size).toBe(0);
  });
});

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useFileStore } from "@/stores/file-store";
import { renderWithProviders } from "@/test/render";
import type { FileInspection } from "@/types";

vi.mock("@/services/files", () => ({
  inspectFiles: vi.fn(),
  pickFiles: vi.fn(async () => []),
  pickFolder: vi.fn(async () => []),
}));

import { FileList } from "./file-list";

const png: FileInspection = {
  path: "/photos/cat.jpg",
  fileName: "cat.jpg",
  extension: "jpg",
  sizeBytes: 2_400_000,
  modifiedAtMs: null,
  format: "png",
  mediaKind: "image",
  mimeType: "image/png",
  detection: "content",
  extensionMismatch: true,
};

beforeEach(() => {
  useFileStore.setState({
    inspecting: false,
    selected: new Set(),
    entries: [
      { id: png.path, status: "ok", file: png },
      {
        id: "/locked.pdf",
        status: "error",
        path: "/locked.pdf",
        error: { code: "PERMISSION_DENIED", message: "No permission to read “locked.pdf”." },
      },
    ],
  });
});

describe("FileList", () => {
  it("shows metadata, mismatch warnings and per-file errors", () => {
    renderWithProviders(<FileList />);
    expect(screen.getByText("cat.jpg")).toBeInTheDocument();
    expect(screen.getByText("PNG")).toBeInTheDocument();
    expect(screen.getByText("Extension mismatch")).toBeInTheDocument();
    expect(screen.getByText("No permission to read “locked.pdf”.")).toBeInTheDocument();
    expect(screen.getByText("2", { selector: "span" })).toBeInTheDocument();
  });

  it("selects all files and removes the selection", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FileList />);
    await user.click(screen.getByRole("checkbox", { name: "Select all files" }));
    expect(useFileStore.getState().selected.size).toBe(2);
    await user.click(screen.getByRole("button", { name: /remove selected/i }));
    expect(useFileStore.getState().entries).toHaveLength(0);
  });

  it("removes a single file with its labelled button", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FileList />);
    await user.click(screen.getByRole("button", { name: "Remove cat.jpg" }));
    expect(useFileStore.getState().entries.map((e) => e.id)).toEqual(["/locked.pdf"]);
  });
});

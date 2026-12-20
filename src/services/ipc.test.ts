import { beforeEach, describe, expect, it, vi } from "vitest";

const core = vi.hoisted(() => ({ invoke: vi.fn(), isTauri: vi.fn(() => true) }));
vi.mock("@tauri-apps/api/core", () => core);

import { call, DESKTOP_REQUIRED, IpcError, isAppError, toAppError } from "./ipc";

describe("isAppError / toAppError", () => {
  it("accepts well-formed errors with known codes only", () => {
    expect(isAppError({ code: "FILE_NOT_FOUND", message: "gone" })).toBe(true);
    expect(isAppError({ code: "SOMETHING_ELSE", message: "x" })).toBe(false);
    expect(isAppError({ code: "INTERNAL" })).toBe(false);
    expect(isAppError(null)).toBe(false);
  });

  it("normalizes strings, errors and unknown values", () => {
    expect(toAppError("boom")).toEqual({ code: "INTERNAL", message: "boom" });
    expect(toAppError(new Error("bad"))).toEqual({ code: "INTERNAL", message: "bad" });
    expect(toAppError(42).code).toBe("INTERNAL");
    const original = { code: "PERMISSION_DENIED" as const, message: "nope", detail: "EACCES" };
    expect(toAppError(original)).toBe(original);
  });
});

describe("call", () => {
  beforeEach(() => {
    core.invoke.mockReset();
    core.isTauri.mockReturnValue(true);
  });

  it("passes typed arguments through to invoke", async () => {
    core.invoke.mockResolvedValue({ items: [], truncated: false });
    await expect(call("inspect_files", { paths: ["/a.png"] })).resolves.toEqual({
      items: [],
      truncated: false,
    });
    expect(core.invoke).toHaveBeenCalledWith("inspect_files", { paths: ["/a.png"] });
  });

  it("wraps structured Rust errors in IpcError, preserving the code", async () => {
    core.invoke.mockRejectedValue({ code: "INVALID_INPUT", message: "No files", detail: "d" });
    const error = await call("inspect_files", { paths: [] }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(IpcError);
    expect(error).toMatchObject({ code: "INVALID_INPUT", message: "No files", detail: "d" });
  });

  it("refuses to call native commands outside the desktop shell", async () => {
    core.isTauri.mockReturnValue(false);
    await expect(call("get_app_info")).rejects.toMatchObject({ code: DESKTOP_REQUIRED.code });
    expect(core.invoke).not.toHaveBeenCalled();
  });
});

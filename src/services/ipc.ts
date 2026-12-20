import { invoke, isTauri } from "@tauri-apps/api/core";

import type {
  AppError,
  AppInfo,
  DependencyStatus,
  ErrorCode,
  InspectionReport,
  SystemInfo,
} from "@/types";

/**
 * The complete, typed IPC contract. Keys must match the Rust command names
 * registered in `src-tauri/src/lib.rs`; argument and result types are generated
 * from Rust. See docs/IPC_CONTRACT.md.
 */
export interface CommandMap {
  // System
  get_app_info: { args: undefined; result: AppInfo };
  get_system_info: { args: undefined; result: SystemInfo };
  check_processing_dependencies: { args: undefined; result: DependencyStatus[] };
  // Files
  inspect_files: { args: { paths: string[] }; result: InspectionReport };
  // Links
  open_link: { args: { url: string }; result: null };
}

export type CommandName = keyof CommandMap;

type ArgsFor<K extends CommandName> = CommandMap[K]["args"] extends undefined
  ? []
  : [args: CommandMap[K]["args"]];

/** An `AppError` raised through IPC, usable with `instanceof` and `throw`. */
export class IpcError extends Error implements AppError {
  readonly code: ErrorCode;
  readonly detail?: string;

  constructor(error: AppError) {
    super(error.message);
    this.name = "IpcError";
    this.code = error.code;
    if (error.detail !== undefined) this.detail = error.detail;
  }
}

/** True when running inside the ConvertX desktop shell (not a plain browser). */
export function isDesktop(): boolean {
  return typeof window !== "undefined" && isTauri();
}

const ERROR_CODES: ReadonlySet<string> = new Set<ErrorCode>([
  "INVALID_INPUT",
  "UNSUPPORTED_FORMAT",
  "INVALID_CONFIGURATION",
  "FILE_NOT_FOUND",
  "PERMISSION_DENIED",
  "INSUFFICIENT_DISK_SPACE",
  "MISSING_DEPENDENCY",
  "PROCESSING_FAILED",
  "CANCELLED",
  "RESOURCE_LIMIT_EXCEEDED",
  "OUTPUT_COLLISION",
  "INTERNAL",
]);

export function isAppError(value: unknown): value is AppError {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.code === "string" &&
    ERROR_CODES.has(candidate.code) &&
    typeof candidate.message === "string"
  );
}

/** Normalizes anything thrown by `invoke` (or our own code) into an `AppError`. */
export function toAppError(error: unknown): AppError {
  if (error instanceof IpcError) return error;
  if (isAppError(error)) return error;
  if (typeof error === "string") return { code: "INTERNAL", message: error };
  if (error instanceof Error) return { code: "INTERNAL", message: error.message };
  return { code: "INTERNAL", message: "An unexpected error occurred." };
}

export const DESKTOP_REQUIRED: AppError = {
  code: "MISSING_DEPENDENCY",
  message: "This feature is only available in the ConvertX desktop app.",
};

/** Calls a Rust command with compile-time checked arguments and result. */
export async function call<K extends CommandName>(
  command: K,
  ...args: ArgsFor<K>
): Promise<CommandMap[K]["result"]> {
  if (!isDesktop()) throw new IpcError(DESKTOP_REQUIRED);
  try {
    return await invoke<CommandMap[K]["result"]>(command, args[0]);
  } catch (error) {
    throw new IpcError(toAppError(error));
  }
}

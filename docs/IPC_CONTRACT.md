# IPC contract

All frontend ↔ Rust communication goes through Tauri commands registered in `src-tauri/src/lib.rs` and called via `call()` in `src/services/ipc.ts`. Types come from Rust via ts-rs (`src/types/bindings/`).

## Conventions

- **Naming:** commands are `snake_case`; JSON fields are `camelCase` (`#[serde(rename_all = "camelCase")]`); enum values are lowercase/camelCase except `ErrorCode` (`SCREAMING_SNAKE_CASE`).
- **Errors:** every fallible command returns `Result<T, AppError>`. The promise rejects with `{ code, message, detail? }`; `call()` rethrows it as `IpcError`. UI logic must branch on `code`, never on `message`.
- **Numbers:** `u64` sizes/timestamps are serialized as JSON numbers (`#[ts(type = "number")]`).
- **Paths:** absolute, UTF-8 strings. Relative paths and `..` components are rejected with `INVALID_INPUT`.
- **Compatibility:** adding fields/variants is non-breaking; renaming or removing them is breaking and must be recorded in `CHANGELOG.md`.
- **Drift prevention:** `cargo test --workspace` regenerates bindings; CI fails if they differ from the committed files. `CommandMap` ties command names to the generated types so `pnpm typecheck` catches misuse.

## Error codes

| Code                      | Meaning                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `INVALID_INPUT`           | Malformed request (empty list, relative path, `..`)                  |
| `UNSUPPORTED_FORMAT`      | Format cannot be decoded/encoded                                     |
| `INVALID_CONFIGURATION`   | Option values invalid or incompatible                                |
| `FILE_NOT_FOUND`          | Input missing                                                        |
| `PERMISSION_DENIED`       | OS denied access                                                     |
| `INSUFFICIENT_DISK_SPACE` | Out of storage                                                       |
| `MISSING_DEPENDENCY`      | FFmpeg/renderer missing, or desktop runtime absent (browser preview) |
| `PROCESSING_FAILED`       | Decoder/encoder/process failure                                      |
| `CANCELLED`               | User cancelled                                                       |
| `RESOURCE_LIMIT_EXCEEDED` | Request or image exceeds configured limits                           |
| `OUTPUT_COLLISION`        | Output exists and policy forbids overwrite                           |
| `INTERNAL`                | Unexpected failure (bug)                                             |

## Implemented commands

| Command                         | Args                             | Result               | Notes                                                                                                                       |
| ------------------------------- | -------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `get_app_info`                  | —                                | `AppInfo`            | name, version, os, arch, debug build, Tauri version                                                                         |
| `get_system_info`               | —                                | `SystemInfo`         | OS, CPU, cores, memory. No host or user names.                                                                              |
| `check_processing_dependencies` | —                                | `DependencyStatus[]` | Runs each candidate binary with `-hide_banner -version` (5 s timeout)                                                       |
| `inspect_files`                 | `{ paths: string[] }` (≤ 10,000) | `InspectionReport`   | Read-only; per-path `ok`/`error`; folders expanded to depth 8 / 2,000 files; `truncated` flag                               |
| `open_link`                     | `{ url: string }` (≤ 2,048)      | `null`               | Opens an `https` link to an allow-listed host (Buy Me a Coffee, YouTube, GitHub, reactbd.com, Medium) in the system browser |

### `InspectionReport`

```ts
type InspectionReport = { items: InspectionOutcome[]; truncated: boolean };
type InspectionOutcome =
  { status: "ok"; file: FileInspection } | { status: "error"; path: string; error: AppError };
type FileInspection = {
  path: string;
  fileName: string;
  extension: string | null;
  sizeBytes: number;
  modifiedAtMs: number | null;
  format: FileFormat | null;
  mediaKind: MediaKind;
  mimeType: string | null;
  detection: "content" | "extension" | "unknown";
  extensionMismatch: boolean;
};
```

The full version adds the commands for the image, video, audio and PDF engines, the job queue, history, settings and presets. They are built step by step in the course (see the README).

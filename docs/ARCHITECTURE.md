# Architecture

> **Starter kit note.** This document describes the full ConvertX app. The starter kit contains its foundation: the `convertx-core` and `convertx-system` crates, the `src-tauri` shell with typed IPC, and the Next.js UI with the design system and app shell. The engine crates (`convertx-image`, `convertx-media`, `convertx-pdf`, `convertx-jobs`, `convertx-storage`) are in the full version and are built in Parts 09–18 of the course.

## Overview

ConvertX is a Tauri 2 desktop application. A statically exported Next.js UI runs in the system WebView and talks to a Rust backend exclusively through typed Tauri commands (request/response) and, from Phase 5, typed events (job progress). All media processing happens in Rust or in external processes Rust supervises (FFmpeg).

```mermaid
flowchart TB
  subgraph WebView["WebView — Next.js static export"]
    Pages["src/app routes"] --> Features["src/features/*"]
    Features --> Stores["Zustand stores"]
    Features --> Queries["TanStack Query hooks"]
    Stores --> Services
    Queries --> Services["src/services (typed IPC)"]
  end
  Services -- "invoke(command, args)" --> Commands
  subgraph Rust["Rust process"]
    Commands["src-tauri: commands/"] -->|spawn_blocking| Core["convertx-core"]
    Commands -->|spawn_blocking| System["convertx-system"]
    Commands -. "Phase 3+" .-> Image["convertx-image"]
    Commands -. "Phase 5" .-> Jobs["convertx-jobs"]
    Jobs -. "Phase 6" .-> Storage["convertx-storage (SQLite)"]
    Jobs -. "Phase 7–8" .-> Media["convertx-video / -audio"]
    Jobs -. "Phase 9" .-> Pdf["convertx-pdf"]
  end
  System --> FF[(FFmpeg / FFprobe)]
  Media -.-> FF
```

## Workspace layout

| Crate                        | Depends on                               | Responsibility                                                                                                              |
| ---------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `convertx-core`              | serde, thiserror, ts-rs                  | `AppError` + stable `ErrorCode`, `FileFormat`/`MediaKind`, magic-byte detection, bounded file/folder inspection, `AppInfo`. |
| `convertx-system`            | core, sysinfo                            | `SystemInfo` snapshot; FFmpeg/FFprobe discovery verified by execution.                                                      |
| `convertx-app` (`src-tauri`) | core, system, tauri, tauri-plugin-dialog | Commands, capabilities, window config. No processing logic.                                                                 |

Future crates (`-image`, `-jobs`, `-storage`, `-video`, `-audio`, `-pdf`) are added by the phase that implements them (ADR-003). **Only `convertx-app` may depend on Tauri.**

## Frontend structure

```
src/
  app/            Next.js routes (layout, providers, pages; static export)
  features/       dashboard, tools (catalog, cards, detail), files, settings, about
  components/
    ui/           shadcn primitives (customized to tokens and desktop density)
    common/       page header, empty/error/planned states, logo, key-value list
    layout/       app shell, sidebar, topbar, status bar, command palette, drop overlay
    conversion/   drop zone, file list, suggested tools
  hooks/          platform detection, hotkeys, native drag-drop, system queries
  services/       ipc.ts (typed CommandMap), files.ts, system.ts
  stores/         ui-store (sidebar, palette), file-store (staged files)
  types/          index.ts + generated bindings/
  styles/         globals.css — design tokens for dark/light
```

The brief's `src/routes/` is replaced by the App Router's `src/app/` (ADR-001).

## Data flow: adding files

```mermaid
sequenceDiagram
  participant U as User
  participant W as WebView (AppShell)
  participant S as file-store
  participant R as Rust inspect_files
  U->>W: drop files / ⌘O picker
  W->>S: addPaths(paths)
  S->>R: invoke("inspect_files", { paths })
  R->>R: validate absolute paths, expand folders (depth 8, ≤2,000 files, no symlinked dirs)
  R->>R: read first 64 bytes per file → detect format
  R-->>S: InspectionReport { items: Ok | Error per path, truncated }
  S-->>W: entries (deduplicated by path)
  W-->>U: list + toast + compatible tools
```

Native drag-and-drop uses `getCurrentWebview().onDragDropEvent` because HTML5 drop events don't expose file-system paths.

## Concurrency model

- Tauri commands are `async`; blocking work runs in `tauri::async_runtime::spawn_blocking` (`commands::blocking`) so the UI thread and async runtime are never blocked.
- Phase 5 introduces the job engine: Tokio for orchestration, a bounded Rayon pool for CPU work, a separate semaphore limiting concurrent FFmpeg processes, and throttled progress events.

## Theming

Semantic CSS variables in `src/styles/globals.css` (`:root/.dark` and `.light`), mapped into Tailwind with `@theme inline`; `next-themes` toggles the class and supports the system preference. See ADR-006.

## Window chrome

macOS uses an overlay title bar with native traffic lights; Windows and Linux keep their native title bars (ADR-007).

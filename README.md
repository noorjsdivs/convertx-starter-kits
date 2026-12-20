<div align="center">

<a href="https://youtu.be/mnqhBF9R2zw">
  <img src=".github/assets/cover.jpg" alt="ConvertX: a Rust desktop app shown in its dark and light themes. Rust Desktop App, Tauri 2 + Next.js, 14 offline tools, free 6-hour course" width="100%" />
</a>

# ConvertX starter kit

**The app shell of ConvertX, the offline desktop media converter built with Rust, Tauri 2 and Next.js.**
The real workspace, tooling, design system and typed IPC, ready to run. The 14 tools are showcase pages that link to the part of the free course that builds each one.

[**▶ Watch the free course**](https://youtu.be/mnqhBF9R2zw) ·
[**☕ Get the full source code**](https://buymeacoffee.com/reactbd/extras) ·
[reactbd.com](https://reactbd.com)

![Rust](https://img.shields.io/badge/Rust-1.95%2B-000000?logo=rust)
![Tauri 2](https://img.shields.io/badge/Tauri-2.13-24c8db?logo=tauri)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

</div>

---

## About

ConvertX is a privacy-first desktop app with 14 tools for images, video, audio and PDF files. Nothing is uploaded: Rust reads the files, drives FFmpeg and runs every job on your machine, and the interface is a statically exported Next.js app inside Tauri.

This starter kit is ConvertX at the end of **Part 08** of the course: the foundation every tool is built on. It runs on macOS, Windows and Linux, in both the **dark and light themes**, with the full app's layout, sidebar and all 14 tools.

It is a starting point, not the product. The image, video, audio and PDF engines, the parallel job queue, SQLite history and presets are in the full version, and the course builds each of them on top of this exact shell.

- **Free course:** <https://youtu.be/mnqhBF9R2zw> (22 parts, 6 h 26 min)
- **Author:** [ReactBD](https://reactbd.com) · [@reactjsbd on YouTube](https://www.youtube.com/@reactjsbd) · [@reactbd on Medium](https://medium.com/@reactbd)

## Get the full version

|                                 |                                           |
| ------------------------------- | ----------------------------------------- |
| ☕ **Get the full source code** | <https://buymeacoffee.com/reactbd/extras> |
| ▶ **Watch the free course**     | <https://youtu.be/mnqhBF9R2zw>            |
| Support the channel             | <https://buymeacoffee.com/reactbd>        |
| Author                          | <https://reactbd.com>                     |

The full version adds:

- **Image engine** (Rust `image`, `webp`, `oxipng`): convert between JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF and ICO, compress to a target size, resize with presets, and edit with crop, rotate, adjustments and watermarks.
- **Video and audio engine** (your FFmpeg build): convert and compress video, convert audio and extract audio tracks, with real progress and safe cancellation.
- **PDF engine** (pure Rust): merge, split, extract pages, PDF to image, image to PDF and optimize.
- **Job engine:** a bounded parallel worker pool with a live queue, cancellation, and outputs that never overwrite your originals.
- **Storage:** SQLite history, settings and presets.
- **Quality gate and shipping:** the full Rust and frontend test suites, CI, and installers for macOS, Windows and Linux.

## The free course

Every part is a chapter of one video. This kit is where Part 08 ends, so you can pick up at **Part 09** and build the engines yourself.

| Part | Chapter                                        | Watch                                           |
| ---- | ---------------------------------------------- | ----------------------------------------------- |
| 00   | Intro: ConvertX and all 14 tools, live         | [0:00](https://youtu.be/mnqhBF9R2zw?t=0)        |
| 01   | Setup on macOS, Windows and Linux              | [9:35](https://youtu.be/mnqhBF9R2zw?t=575)      |
| 02   | The architecture, and an empty project         | [15:20](https://youtu.be/mnqhBF9R2zw?t=920)     |
| 03   | Rust essentials for this project               | [21:33](https://youtu.be/mnqhBF9R2zw?t=1293)    |
| 04   | The core crate: errors and file formats        | [43:53](https://youtu.be/mnqhBF9R2zw?t=2633)    |
| 05   | Inspection, safe outputs and cancellation      | [1:04:07](https://youtu.be/mnqhBF9R2zw?t=3847)  |
| 06   | System checks, Tauri commands and typed IPC    | [1:30:54](https://youtu.be/mnqhBF9R2zw?t=5454)  |
| 07   | The design system                              | [1:53:43](https://youtu.be/mnqhBF9R2zw?t=6823)  |
| 08   | The app shell · **this starter kit**           | [2:11:47](https://youtu.be/mnqhBF9R2zw?t=7907)  |
| 09   | Image engine: options and safe decoding        | [2:31:43](https://youtu.be/mnqhBF9R2zw?t=9103)  |
| 10   | Image engine: encoders, target size and resize | [2:52:14](https://youtu.be/mnqhBF9R2zw?t=10334) |
| 11   | Image engine: editing and watermarks           | [3:12:24](https://youtu.be/mnqhBF9R2zw?t=11544) |
| 12   | The job engine                                 | [3:25:15](https://youtu.be/mnqhBF9R2zw?t=12315) |
| 13   | History, settings and presets with SQLite      | [3:53:36](https://youtu.be/mnqhBF9R2zw?t=14016) |
| 14   | The image tools and the drop ring              | [4:17:17](https://youtu.be/mnqhBF9R2zw?t=15437) |
| 15   | FFmpeg foundations                             | [4:34:27](https://youtu.be/mnqhBF9R2zw?t=16467) |
| 16   | The video engine and tools                     | [5:00:35](https://youtu.be/mnqhBF9R2zw?t=18035) |
| 17   | Audio and the media UI                         | [5:18:20](https://youtu.be/mnqhBF9R2zw?t=19100) |
| 18   | The PDF engine and tools                       | [5:37:04](https://youtu.be/mnqhBF9R2zw?t=20224) |
| 19   | Testing and the quality gate                   | [5:57:59](https://youtu.be/mnqhBF9R2zw?t=21479) |
| 20   | Shipping on every OS                           | [6:13:16](https://youtu.be/mnqhBF9R2zw?t=22396) |
| 21   | Recap and what to build next                   | [6:22:32](https://youtu.be/mnqhBF9R2zw?t=22952) |

## What's included

```
convertx-starter-kits/
├─ crates/
│  ├─ convertx-core/     Domain types, stable error codes, content-based format detection,
│  │                     safe file inspection, atomic outputs, cancellation (no Tauri)
│  └─ convertx-system/   System snapshot, FFmpeg/FFprobe discovery and verification
├─ src-tauri/            Thin Tauri 2 shell: plugins, least-privilege capabilities,
│                        typed commands, native menu
├─ src/
│  ├─ app/               Next.js routes (static export): overview, all tools, a page per tool,
│  │                     settings, about
│  ├─ features/          Dashboard, file staging, tools showcase, settings, about
│  ├─ components/        shadcn/ui primitives, the app shell (sidebar, top bar, command palette,
│  │                     status bar, theme toggle), file drop zone and list
│  ├─ services/          Typed IPC: every `invoke` goes through services/ipc.ts
│  ├─ stores/            Zustand (UI chrome, staged files)
│  ├─ styles/            Design tokens for the dark and light themes
│  └─ types/bindings/    TypeScript types generated from Rust by ts-rs
└─ docs/                 Architecture, IPC contract, security, Windows notes, troubleshooting
```

What works in the kit:

- **Drop files or folders** (desktop app): ConvertX reads each file's first bytes, identifies the real format, flags a wrong extension and lists the files. Nothing is converted here; that's what the engines in the full version do.
- **Dark and light themes**, plus "System". Dark is the default.
- **Settings:** appearance, system information (OS, CPU, cores, memory) and FFmpeg detection.
- **Command palette** (⌘K / Ctrl+K), keyboard shortcuts and the native menu.
- **All 14 tools** in the sidebar and on the overview. Each tool page explains what the tool does, links to the course chapter that builds it, and links to the full source code.

All the outside links live in one file, `src/lib/links.ts`. In the desktop app they open in your browser through a small Rust command, `open_link`, which only accepts `https` links to the kit's own sites.

## Setup

You need:

- **Rust 1.95 or newer** (`rustup update stable`)
- **Node.js 22 or newer** and **pnpm 10** (`corepack enable`)
- **Tauri 2's system prerequisites**: Xcode Command Line Tools on macOS, WebView2 and the MSVC build tools on Windows, WebKitGTK 4.1 on Linux. See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) and [`docs/WINDOWS.md`](docs/WINDOWS.md).
- FFmpeg is optional. Settings shows whether one is found.

```bash
git clone https://github.com/noorjsdivs/convertx-starter-kits.git
cd convertx-starter-kits
pnpm run bootstrap   # install, check prerequisites, prefetch Rust crates
pnpm app:dev         # the desktop app
```

To preview only the interface in a browser (native features off), run `pnpm dev` and open <http://localhost:3000>.

A `.env` file is optional. To change the "Get the full source code" link, copy the example and edit it:

```bash
cp .env.example .env
```

### Scripts

| Command                                                     | What it does                                          |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm app:dev`                                              | The desktop app (Next.js dev server + Tauri)          |
| `pnpm dev`                                                  | The interface in a browser, native features off       |
| `pnpm app:build`                                            | Release bundles in `target/release/bundle` (unsigned) |
| `pnpm check:env`                                            | Checks the Rust, Cargo, Node.js and pnpm versions     |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build` | ESLint, TypeScript, Vitest, static export             |
| `pnpm types:bindings`                                       | Regenerates the TypeScript types from Rust            |
| `cargo test --workspace`                                    | The Rust tests                                        |

The quality gate, as CI runs it:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

## Docs

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): how the WebView, the Tauri shell and the Rust crates fit together
- [`docs/IPC_CONTRACT.md`](docs/IPC_CONTRACT.md): every command, its arguments, results and error codes
- [`docs/SECURITY.md`](docs/SECURITY.md): capabilities, content security policy and IPC input validation
- [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md) and [`docs/WINDOWS.md`](docs/WINDOWS.md)
- [`CONTRIBUTING.md`](CONTRIBUTING.md): conventions and how a tool is added

## License

The starter kit is [MIT licensed](LICENSE). The full ConvertX source code is available separately on [Buy Me a Coffee](https://buymeacoffee.com/reactbd/extras).

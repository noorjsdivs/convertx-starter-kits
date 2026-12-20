# Troubleshooting

## FFmpeg / FFprobe shows "Not found"

ConvertX looks for each binary in this order and only accepts it after running `<binary> -hide_banner -version` successfully (5 s timeout):

1. **Bundled** — next to the ConvertX executable (sidecar layout, not used in development).
2. **PATH** — every absolute directory on `PATH`.
3. **Known locations**
   - macOS: `/opt/homebrew/bin`, `/usr/local/bin`, `/opt/local/bin`
   - Linux: `/usr/bin`, `/usr/local/bin`, `/snap/bin`
   - Windows: `%ProgramFiles%\ffmpeg\bin`, `%LOCALAPPDATA%\ffmpeg\bin`, `%USERPROFILE%\scoop\shims`, `%ProgramData%\chocolatey\bin`

Fixes:

- Install it: `brew install ffmpeg` (macOS), `winget install --id Gyan.FFmpeg` (Windows), `sudo apt install ffmpeg` / `sudo dnf install ffmpeg` (Linux), then **Settings → Dependencies → Re-check**.
- **macOS, app launched from Finder/Dock:** GUI apps receive a minimal `PATH` (`/usr/bin:/bin:/usr/sbin:/sbin`) that excludes Homebrew. ConvertX still finds Homebrew installs through the known locations above; a custom install directory must be added to one of them or to the system PATH.
- If found but marked unavailable, the "problem" text explains why (could not start, non-zero exit, timed out, unrecognized version output). Try running `ffmpeg -version` in a terminal.

## Linux: build fails on WebKitGTK / system libraries

Tauri 2 needs the WebKitGTK 4.1 stack. On Debian/Ubuntu:

```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

See the Tauri 2 prerequisites page for Fedora, Arch and openSUSE equivalents.

## Windows: blank window or startup failure

Tauri uses **Microsoft Edge WebView2**. It is preinstalled on Windows 10 (recent) and 11; otherwise install the Evergreen WebView2 Runtime. Building also requires the MSVC build tools ("Desktop development with C++").

## `rustc X is not supported by the following packages` / MSRV errors

The workspace requires Rust **1.95+** (Tauri 2.13 needs 1.92, `sysinfo` 0.40 needs 1.95):

```bash
rustup update stable
rustc --version
```

## TypeScript errors after changing Rust types (stale bindings)

`src/types/bindings/*.ts` is generated from Rust by ts-rs. After changing any type that derives `TS`:

```bash
cargo test --workspace
pnpm typecheck
```

Never edit the generated files by hand.

## `pnpm install` problems

- Use the pinned pnpm (`packageManager: pnpm@10.24.0`); enable it with `corepack enable` if needed.
- Peer-dependency warnings about ESLint 10 mean ESLint was upgraded; ConvertX pins **ESLint 9** because `eslint-config-next` plugins do not yet support 10 (ADR-005).
- TypeScript must stay on **6.0.x**; `typescript-eslint` does not support 7.x yet.
- If the lockfile is corrupted: delete `node_modules` and run `pnpm install` (do not delete `pnpm-lock.yaml` without review).

## Dev console: `Uncaught ReferenceError: Cannot access 'eq' before initialization`

Seen in the WebKit dev console during `pnpm app:dev`, originating from Next.js's own `next-devtools` chunk. It is **dev-only and harmless** — the app renders and works normally, and the static production export does not include the dev tools. Ignore it unless the stack trace points into `src/`.

## Port 3000 already in use

`pnpm app:dev` starts `next dev --port 3000` and Tauri expects `devUrl: http://localhost:3000`. Stop the other process (`lsof -i :3000` on macOS/Linux) or change both the `dev` script port and `build.devUrl` in `src-tauri/tauri.conf.json`.

## Native features say "desktop app required"

You are running `pnpm dev` in a browser. File picking, drag-and-drop paths, dependency checks and system info require the Tauri shell: use `pnpm app:dev`.

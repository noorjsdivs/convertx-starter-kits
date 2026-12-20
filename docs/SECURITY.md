# Security

ConvertX processes untrusted files with native code. The threat model: **malicious or malformed input files**, **a compromised or buggy WebView sending arbitrary IPC**, and **untrusted external binaries**. Remote attackers are out of scope because the app makes no network connections.

## Implemented controls (Phase 1)

### Tauri

- **Capabilities, least privilege** (`src-tauri/capabilities/default.json`): `core:default`, `core:window:allow-start-dragging` (drag region) and `dialog:allow-open` only. No `fs`, `shell` or `http` plugins, and no opener permission for the frontend: outside links go through the Rust `open_link` command, which only opens `https` links to an allow-list of hosts (Buy Me a Coffee, YouTube, GitHub, reactbd.com, Medium) and rejects credentials, ports, whitespace and URLs over 2,048 characters.
- **CSP** (`tauri.conf.json`): `default-src 'self'`; `script-src 'self'` (Tauri adds hashes for the static export's inline scripts); `connect-src ipc: http://ipc.localhost`; `img-src` limited to self, `asset:`, data and blob; `object-src 'none'`; `form-action 'none'`; `frame-ancestors 'none'`. `style-src` allows inline styles (required by Radix/Motion positioning).
- `freezePrototype: true`; `withGlobalTauri: false`.
- No arbitrary shell/process execution is exposed to the frontend.

### IPC validation

- Paths must be absolute without `..` components; empty requests are rejected; at most 10,000 paths per request.
- Folder expansion is bounded (depth 8, 2,000 files), skips hidden files and **does not follow symlinked directories**.
- Inspection reads at most 64 bytes per file and never writes.

### Processes

- External binaries run with `std::process::Command` and explicit argument arrays — never a shell — with stdin closed, a 5 s timeout, and kill+reap on timeout. Windows uses `CREATE_NO_WINDOW`.

### Rust

- `unsafe_code = "forbid"` across the workspace; `unwrap`/`expect` linted outside tests.

### Privacy

- No telemetry, analytics, remote fonts (Geist is bundled), or background requests.
- System info excludes host and user names. Error messages use file names, not full paths.
- Logs default to `info` and never log paths at `info` or above.

## Planned controls

| Phase | Control                                                                                                                                                                                        |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3     | Image dimension / decoded pixel limits (decompression bombs); `image` crate `Limits`; output path validation and template sanitization; temp-file + atomic finalize; never overwrite originals |
| 3     | Scoped `opener` permissions for reveal/open of produced outputs only                                                                                                                           |
| 5     | Child-process cleanup on cancel and on app exit; temp cleanup on startup                                                                                                                       |
| 7     | FFmpeg: allow-listed codecs/options only, `-protocol_whitelist file,pipe`, no user-supplied flags, `-nostdin`, sanitized stderr in diagnostics, timeouts                                       |
| 9     | Encrypted PDFs: passwords never logged or stored; warn before invalidating signatures; no bypassing protections                                                                                |
| 11    | Full security review, `cargo audit` / `cargo deny`, `pnpm audit` in CI                                                                                                                         |

## Reporting

Until a public repository exists, report issues privately to the maintainer.

# Licensing

> **ConvertX is licensed under the [MIT License](../LICENSE), © 2026 ReactBD** (decided 2026-12-17, ADR-012). This document tracks third-party obligations. Nothing here is legal advice.

## Current dependency licenses

All Rust and JavaScript dependencies in use are permissive (MIT, Apache-2.0, ISC, BSD) — compatible with either an open-source or a proprietary/commercial ConvertX. Geist fonts are SIL Open Font License 1.1 (bundling permitted; licence text must accompany redistribution). Lucide icons: ISC.

A generated third-party notice file (`cargo about` / `cargo deny` for Rust, `license-checker` or equivalent for JS) will be produced in Phase 11 and shipped in the bundle and the About screen.

## FFmpeg — the deciding factor

| Build                                       | Terms               | Implications for ConvertX                                                                                                                                                                                                        |
| ------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LGPL (default configure)                    | LGPL-2.1+           | May be shipped with a proprietary app if dynamically linked or run as a separate executable, licence text and source offer are provided, and users can replace it. Running it as a **sidecar process** satisfies the separation. |
| GPL (`--enable-gpl`, e.g. with x264/x265)   | GPL-2.0+            | Shipping it alongside ConvertX is arguably still "mere aggregation" for a separate process, but distribution must include GPL source/offer; many distributors avoid it for commercial apps.                                      |
| Non-free (`--enable-nonfree`, e.g. fdk-aac) | Not redistributable | **Must never be bundled.**                                                                                                                                                                                                       |

The development machine’s Homebrew FFmpeg 8.1.2 is a **GPL-3.0** build (`--enable-gpl --enable-version3`, verified) — fine for local development, not for bundling. The app detects and displays GPL/non-free builds in Settings → Dependencies.

## Codec patents

H.264, HEVC and AAC are patent-encumbered in some jurisdictions; AV1, VP8/VP9 and Opus are royalty-free. Using OS-provided encoders (VideoToolbox, Media Foundation) shifts licensing to the platform vendor. To be evaluated with counsel before a commercial release.

## PDF rendering

In the full version: hayro (Apache-2.0/MIT, pure Rust) renders PDF pages; no native PDF library is bundled (ADR-016). libwebp (BSD-3) is compiled into the binary by the `webp` crate; rav1e (BSD-2) for AVIF encoding; SQLite (public domain) via rusqlite. The watermark font Geist SemiBold is OFL-1.1; its licence is in `crates/convertx-image/assets/Geist-OFL.txt` and must ship with the app.

## Decisions

1. ~~Project license~~ — **MIT, © ReactBD** (ADR-012). MIT is compatible with every current dependency and with running an LGPL FFmpeg as a separate sidecar process. A GPL FFmpeg must still not be bundled in a release.
2. FFmpeg distribution strategy — the full version uses the FFmpeg installed on the system; nothing is bundled.

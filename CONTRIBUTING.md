# Contributing to ConvertX

This starter kit follows the same rules as the full ConvertX app: Rust owns all processing, the frontend renders state and calls typed commands, originals are never modified, and nothing is presented as working until it works.

## Setup

Prerequisites: Rust **1.95+** (`rustup update stable`), Node 22+, pnpm 10 (`corepack enable`), platform Tauri 2 prerequisites (Xcode CLT on macOS, WebView2 + MSVC on Windows, WebKitGTK 4.1 on Linux — see `docs/TROUBLESHOOTING.md`). FFmpeg is optional (Settings shows whether one is found).

```bash
pnpm run bootstrap   # install deps, check prerequisites (pnpm check:env), prefetch crates
pnpm app:dev        # desktop app (Next dev server + Tauri)
pnpm dev            # browser-only UI preview; native features disabled
pnpm app:build      # release bundles in target/release/bundle (unsigned)
```

By contributing you agree that your contributions are licensed under the project's [MIT License](LICENSE).

## Quality gate

Every change must pass all of these locally and in CI:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Do not silence warnings, skip tests or loosen lints to make checks pass.

## Branches and commits

- Branch from `main`: `feat/<phase>-<topic>`, `fix/<topic>`, `docs/<topic>`.
- Conventional Commits: `feat(image): add AVIF encoder`, `fix(ipc): …`, `docs: …`.
- Keep pull requests focused on one concern and reviewable.
- **AI agents never commit, push, tag or publish without explicit approval** from the project owner.
- Never commit secrets, certificates, `.env` files or FFmpeg binaries.

## Regenerating IPC bindings

Rust types that cross IPC derive `ts_rs::TS`. After changing them:

```bash
cargo test --workspace      # writes src/types/bindings/*.ts
```

Commit the regenerated files; CI fails if they are stale. Never edit them by hand.

## Adding a tool

1. **Engine** — implement processing in the relevant crate (`crates/convertx-image`, …), Tauri-free, with unit tests that check output correctness (not just exit status).
2. **Command** — add a thin `#[tauri::command]` in `src-tauri/src/commands/`, validate input, run blocking work off the async runtime (job engine once available), return `Result<T, AppError>`, and register it in `src-tauri/src/lib.rs`. Add only the capability permissions it needs.
3. **Contract** — regenerate bindings, add the command to `CommandMap` in `src/services/ipc.ts` and a typed wrapper in `src/services/`. Document it in `docs/IPC_CONTRACT.md`.
4. **UI** — build the feature under `src/features/<tool>/` using shared conversion components and semantic theme tokens; handle loading, errors and cancellation.
5. **Screen** — replace the tool's showcase page (`src/features/tools/tool-showcase.tsx`) with a real screen only once its engine works end to end and is tested.
6. **Docs** — update `docs/IPC_CONTRACT.md` and the README.

The free course builds every engine step by step (the chapter for each tool is on its page and in the README), and the complete source code is linked there too.

## Style

- Rust: idiomatic, documented public APIs, no `unsafe`, no `unwrap`/`expect` outside tests, explicit argument arrays for processes.
- TypeScript: strict, no `any`, `import type`, business logic outside presentation components, cleaned-up subscriptions.
- UI: semantic tokens only, accessible labels, keyboard support, reduced-motion friendly.
- Formatting: `cargo fmt` and `pnpm format` (Prettier with the Tailwind plugin).

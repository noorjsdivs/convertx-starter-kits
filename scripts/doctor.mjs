#!/usr/bin/env node
// ConvertX environment doctor.
//
// Verifies the prerequisites for building ConvertX with the standard Tauri 2
// toolchain. It only *reads* the environment: it never installs anything.
// Exit code 1 means a required prerequisite is missing.
//
// Usage: pnpm check:env  (note: `pnpm doctor` and `pnpm setup` are pnpm built-ins)

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const platform = process.platform;
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);
const ok = (msg) => console.log(`  ${paint(32, "✔")} ${msg}`);
const warn = (msg) => console.log(`  ${paint(33, "!")} ${msg}`);
const fail = (msg) => console.log(`  ${paint(31, "✖")} ${msg}`);
const hint = (msg) => console.log(`      ${paint(2, msg)}`);

let failures = 0;
let warnings = 0;

/** Runs a fixed command (never user input) and returns trimmed stdout or null. */
function run(command, args = []) {
  // Windows .cmd shims (pnpm.cmd) can only be launched through a shell.
  const shell = platform === "win32";
  const result = spawnSync(command, args, { encoding: "utf8", shell, timeout: 15_000 });
  if (result.error || result.status !== 0) return null;
  return `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
}

function parseVersion(text) {
  const match = text?.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  return match ? match.slice(1, 4).map((n) => Number(n ?? 0)) : null;
}

function atLeast(version, minimum) {
  for (let i = 0; i < 3; i += 1) {
    if ((version[i] ?? 0) !== (minimum[i] ?? 0)) return (version[i] ?? 0) > (minimum[i] ?? 0);
  }
  return true;
}

function requireTool({ label, command, args, minimum, install }) {
  const output = run(command, args);
  const version = parseVersion(output);
  if (!version) {
    failures += 1;
    fail(`${label} not found`);
    hint(install);
    return;
  }
  const shown = version.join(".");
  if (minimum && !atLeast(version, minimum)) {
    failures += 1;
    fail(`${label} ${shown} — ${minimum.join(".")} or newer is required`);
    hint(install);
    return;
  }
  ok(`${label} ${shown}`);
}

// Minimum versions come from the project files, so they cannot drift.
const cargoToml = readFileSync(join(root, "Cargo.toml"), "utf8");
const msrv = parseVersion(cargoToml.match(/rust-version\s*=\s*"([^"]+)"/)?.[1]) ?? [1, 95, 0];
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const pnpmMin = parseVersion(pkg.packageManager?.split("@")[1]) ?? [10, 0, 0];

console.log(paint(1, "\nConvertX doctor\n"));
console.log(`Platform: ${platform} ${process.arch}\n`);

console.log(paint(1, "Toolchain"));
requireTool({
  label: "Rust (rustc)",
  command: "rustc",
  args: ["--version"],
  minimum: msrv,
  install: "Install via https://rustup.rs, or update with: rustup update stable",
});
requireTool({
  label: "Cargo",
  command: "cargo",
  args: ["--version"],
  install: "Installed together with Rust by rustup.",
});
requireTool({
  label: "Node.js",
  command: "node",
  args: ["--version"],
  minimum: [22, 0, 0],
  install: "Install Node.js 22 LTS or newer from https://nodejs.org",
});
requireTool({
  label: "pnpm",
  command: "pnpm",
  args: ["--version"],
  minimum: [pnpmMin[0], 0, 0],
  install: "Enable it with: corepack enable pnpm",
});

console.log(paint(1, "\nPlatform prerequisites (Tauri 2)"));
if (platform === "darwin") {
  const xcode = run("xcode-select", ["-p"]);
  if (xcode) ok(`Xcode Command Line Tools (${xcode})`);
  else {
    failures += 1;
    fail("Xcode Command Line Tools not found");
    hint("Install with: xcode-select --install");
  }
} else if (platform === "linux") {
  const libs = ["webkit2gtk-4.1", "javascriptcoregtk-4.1", "libsoup-3.0", "openssl", "librsvg-2.0"];
  if (!run("pkg-config", ["--version"])) {
    failures += 1;
    fail("pkg-config not found");
  }
  const missing = libs.filter((lib) => run("pkg-config", ["--exists", lib]) === null);
  if (missing.length === 0) ok("WebKitGTK 4.1 and system libraries");
  else {
    failures += 1;
    fail(`Missing system libraries: ${missing.join(", ")}`);
    hint(
      "Debian/Ubuntu: sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file " +
        "libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev",
    );
  }
} else if (platform === "win32") {
  const key =
    "HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
  if (run("reg", ["query", `"${key}"`, "/v", "pv"])) ok("Microsoft Edge WebView2 Runtime");
  else {
    warnings += 1;
    warn("WebView2 Runtime not detected (preinstalled on Windows 11)");
    hint("Download: https://developer.microsoft.com/microsoft-edge/webview2/");
  }
  warn("Ensure Visual Studio Build Tools with 'Desktop development with C++' are installed");
  warnings += 1;
}

// libwebp and the bundled SQLite are compiled from C sources by Cargo.
console.log(paint(1, "\nC toolchain (libwebp, SQLite)"));
if (platform === "win32") {
  warnings += 1;
  warn("The MSVC C/C++ compiler from Visual Studio Build Tools is required");
} else {
  const cc = run("cc", ["--version"]);
  if (cc) ok(`C compiler (${cc.split("\n")[0]})`);
  else {
    failures += 1;
    fail("No C compiler (cc) found");
    hint(
      platform === "darwin"
        ? "Install with: xcode-select --install"
        : "Debian/Ubuntu: sudo apt install build-essential",
    );
  }
}

console.log(paint(1, "\nOptional processing engines"));
for (const tool of ["ffmpeg", "ffprobe"]) {
  const output = run(tool, ["-hide_banner", "-version"]);
  const version = output?.match(new RegExp(`${tool} version (\\S+)`))?.[1];
  if (version)
    ok(`${tool} ${version}${/--enable-gpl/.test(output) ? " (GPL build — do not bundle)" : ""}`);
  else {
    warnings += 1;
    warn(`${tool} not found — video and audio tools will be unavailable`);
    hint(
      "macOS: brew install ffmpeg · Windows: winget install --id Gyan.FFmpeg · Linux: sudo apt install ffmpeg",
    );
  }
}

console.log(paint(1, "\nProject"));
if (existsSync(join(root, "node_modules", ".pnpm"))) ok("JavaScript dependencies installed");
else {
  failures += 1;
  fail("JavaScript dependencies not installed");
  hint("Run: pnpm install");
}

console.log();
if (failures > 0) {
  console.log(paint(31, `${failures} required prerequisite(s) missing.`));
  process.exit(1);
}
console.log(
  paint(32, "Ready to build.") +
    (warnings > 0 ? paint(33, ` (${warnings} optional warning(s))`) : "") +
    "\n  pnpm app:dev     run the desktop app" +
    "\n  pnpm check       run the frontend checks (cargo test covers Rust)" +
    "\n  pnpm app:build   build installers into target/release/bundle\n",
);

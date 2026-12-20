# ConvertX on Windows

ConvertX is a desktop app built with Tauri 2, so the same source code builds a native Windows app. This guide is for tutorial viewers on Windows 10 (1803 or later) and Windows 11 (x64).

There are two ways to get it:

- **Install a ready-made installer** from the GitHub Actions "Installers" workflow. See section 1.
- **Build it yourself from source**, which is what the tutorial shows. See section 2.

## 1. Install from an installer

1. In the repository on GitHub, open **Actions → Installers** and choose a successful run.
   - The workflow runs automatically for every `v*` tag.
   - Maintainers can also start it by hand with **Run workflow**.
2. Download the **`ConvertX-windows-x64`** artifact and unzip it. It contains two installers:
   - `ConvertX_<version>_x64-setup.exe`: the NSIS installer, recommended. It installs for your user only and needs no administrator rights.
   - `ConvertX_<version>_x64_en-US.msi`: for IT and managed deployments.
3. Run the installer.
   - The installers are **not code-signed**, so SmartScreen shows "Windows protected your PC". Choose **More info → Run anyway**.
   - Code signing is covered in the full version and in Part 20 of the course.
4. Install FFmpeg for the video and audio tools (see 2.5). Image and PDF tools work without it.

The app uses Microsoft Edge **WebView2**, which ships with Windows 10 (1803 and later) and Windows 11. If it is missing, the installer downloads it once. After that, ConvertX never goes online.

## 2. Build from source

Run these in **PowerShell**. Each `winget` ID below was checked against [microsoft/winget-pkgs](https://github.com/microsoft/winget-pkgs).

### 2.1 Microsoft C++ Build Tools

Rust links Windows programs with the MSVC toolchain. This installs the "Desktop development with C++" workload:

```powershell
winget install --id Microsoft.VisualStudio.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

You can use the graphical installer instead: tick **Desktop development with C++**.

### 2.2 Rust

```powershell
winget install --id Rustlang.Rustup
rustup default stable-msvc
```

Close and reopen PowerShell, then check with `rustc --version`. You need Rust 1.95 or newer.

### 2.3 Node.js and pnpm

```powershell
winget install --id OpenJS.NodeJS
npm install --global pnpm@10.24.0
```

Recent Node.js versions no longer ship Corepack, so pnpm is installed with npm.

### 2.4 Git

```powershell
winget install --id Git.Git
```

The repository's `.gitattributes` keeps every file in LF line endings, so the format checks pass on Windows exactly as on macOS.

### 2.5 FFmpeg (video and audio tools)

```powershell
winget install --id Gyan.FFmpeg
```

Restart ConvertX (and PowerShell) after installing. ConvertX finds FFmpeg in these places:

- on `PATH` (winget adds it there),
- in `%ProgramFiles%\ffmpeg\bin` or `%LOCALAPPDATA%\ffmpeg\bin`,
- in Scoop's `shims` folder or Chocolatey's `bin` folder.

To check it, open **Settings → Dependencies** in the app.

### 2.6 Clone, check and run

```powershell
git clone <your fork URL> convertx
cd convertx
pnpm run bootstrap   # installs JS deps, checks every prerequisite, prefetches crates
pnpm app:dev         # opens the desktop app with hot reload
```

`pnpm run bootstrap` uses the same doctor script as macOS. It names anything that is missing and gives the install command.

### 2.7 Test and build the installer

```powershell
pnpm verify          # full quality gate: Rust + frontend
pnpm app:build       # release build
```

The installers are written to:

- `target\release\bundle\nsis\ConvertX_<version>_x64-setup.exe`
- `target\release\bundle\msi\ConvertX_<version>_x64_en-US.msi`

Building the MSI needs the Windows **VBSCRIPT** optional feature, which is on by default. If you see `failed to run light.exe`, enable it under **Settings → Apps → Optional features → More Windows features**.

## 3. What differs from macOS

| Area         | macOS                                                  | Windows                                                                                                                                               |
| ------------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title bar    | Transparent, with traffic lights over the sidebar      | Standard Windows title bar                                                                                                                            |
| Menu bar     | Native menu (File, View, Go, Tools…)                   | No menu bar. The same actions are in the sidebar, the command palette (Ctrl K) and shortcuts (Ctrl 1, Ctrl 2, Ctrl J, Ctrl Y, Ctrl B, Ctrl O, Ctrl ,) |
| Shortcut key | ⌘                                                      | Ctrl                                                                                                                                                  |
| Demo media   | `pnpm demo:media` also makes a HEIC sample with `sips` | Same set without the HEIC sample                                                                                                                      |
| App data     | `~/Library/Application Support/app.convertx.desktop`   | `%APPDATA%\app.convertx.desktop`                                                                                                                      |

On Windows, FFmpeg runs without opening a console window (`CREATE_NO_WINDOW`). Error messages show file names only, never full paths, on both systems.

## 4. Troubleshooting

- **`link.exe not found`**: the C++ Build Tools are missing or Rust uses the GNU toolchain. Repeat 2.1, then run `rustup default stable-msvc`.
- **`pnpm` is not recognized**: reopen PowerShell after 2.3. If it still fails, check that `npm prefix -g` is on your `PATH`.
- **`pnpm format:check` reports every file**: the clone was made before `.gitattributes` existed. Run `git rm --cached -r . ; git reset --hard` in a clean working tree to re-checkout with LF.
- **Video tools say "FFmpeg not found"**: restart the app after installing FFmpeg, then open **Settings → Dependencies → Re-check**.

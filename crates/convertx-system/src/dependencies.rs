//! Discovery and verification of external processing tools (FFmpeg, FFprobe).
//!
//! Lookup order:
//! 1. A binary bundled next to the ConvertX executable (Tauri sidecar layout).
//! 2. Every directory on `PATH`.
//! 3. Well-known platform install locations. This matters on macOS, where apps
//!    launched from Finder receive a minimal `PATH` that excludes Homebrew.
//!
//! A candidate only counts as available after it has been **executed** with an
//! explicit argument array (`-hide_banner -version`) and produced a parseable
//! version line within a timeout. No shell is ever involved.

use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use ts_rs::TS;

const PROBE_TIMEOUT: Duration = Duration::from_secs(5);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum DependencyKind {
    Ffmpeg,
    Ffprobe,
}

impl DependencyKind {
    pub const ALL: [Self; 2] = [Self::Ffmpeg, Self::Ffprobe];

    pub const fn binary_name(self) -> &'static str {
        match self {
            Self::Ffmpeg => "ffmpeg",
            Self::Ffprobe => "ffprobe",
        }
    }
}

/// Where a working binary was found.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum DependencySource {
    Bundled,
    SystemPath,
    KnownLocation,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct DependencyStatus {
    pub kind: DependencyKind,
    pub available: bool,
    pub version: Option<String>,
    pub path: Option<String>,
    pub source: Option<DependencySource>,
    /// Build configured with `--enable-gpl` (affects redistribution terms).
    pub gpl_enabled: bool,
    /// Build configured with `--enable-nonfree` (not redistributable).
    pub nonfree_enabled: bool,
    /// Human-readable reason when unavailable.
    pub problem: Option<String>,
}

impl DependencyStatus {
    fn missing(kind: DependencyKind, problem: impl Into<String>) -> Self {
        Self {
            kind,
            available: false,
            version: None,
            path: None,
            source: None,
            gpl_enabled: false,
            nonfree_enabled: false,
            problem: Some(problem.into()),
        }
    }
}

/// Checks every known dependency. Blocking: call from a worker thread.
pub fn check_all(bundle_dir: Option<&Path>) -> Vec<DependencyStatus> {
    DependencyKind::ALL
        .iter()
        .map(|&kind| check(kind, bundle_dir))
        .collect()
}

/// Locates and verifies one dependency. Blocking: call from a worker thread.
pub fn check(kind: DependencyKind, bundle_dir: Option<&Path>) -> DependencyStatus {
    let mut last_problem = None;
    for (candidate, source) in candidates(kind, bundle_dir) {
        match probe(&candidate) {
            Ok(output) => {
                let Some(version) = parse_version(&output, kind.binary_name()) else {
                    last_problem =
                        Some("The binary did not report a recognizable version.".to_owned());
                    continue;
                };
                tracing::debug!(dependency = kind.binary_name(), ?source, %version, "dependency verified");
                return DependencyStatus {
                    kind,
                    available: true,
                    version: Some(version),
                    path: Some(candidate.to_string_lossy().into_owned()),
                    source: Some(source),
                    gpl_enabled: output.contains("--enable-gpl"),
                    nonfree_enabled: output.contains("--enable-nonfree"),
                    problem: None,
                };
            }
            Err(problem) => last_problem = Some(problem),
        }
    }
    DependencyStatus::missing(
        kind,
        last_problem
            .unwrap_or_else(|| format!("{} was not found on this system.", kind.binary_name())),
    )
}

fn executable_name(base: &str) -> String {
    if cfg!(windows) {
        format!("{base}.exe")
    } else {
        base.to_owned()
    }
}

/// Candidate paths in priority order, de-duplicated, existing files only.
fn candidates(kind: DependencyKind, bundle_dir: Option<&Path>) -> Vec<(PathBuf, DependencySource)> {
    let exe = executable_name(kind.binary_name());
    let mut out: Vec<(PathBuf, DependencySource)> = Vec::new();
    let mut push = |path: PathBuf, source| {
        if path.is_file() && !out.iter().any(|(p, _)| p == &path) {
            out.push((path, source));
        }
    };

    if let Some(dir) = bundle_dir {
        push(dir.join(&exe), DependencySource::Bundled);
    }
    if let Some(path_var) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&path_var) {
            if dir.is_absolute() {
                push(dir.join(&exe), DependencySource::SystemPath);
            }
        }
    }
    for dir in known_locations() {
        push(dir.join(&exe), DependencySource::KnownLocation);
    }
    out
}

fn known_locations() -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = Vec::new();
    if cfg!(target_os = "macos") {
        dirs.extend(["/opt/homebrew/bin", "/usr/local/bin", "/opt/local/bin"].map(PathBuf::from));
    } else if cfg!(target_os = "linux") {
        dirs.extend(["/usr/bin", "/usr/local/bin", "/snap/bin"].map(PathBuf::from));
    } else if cfg!(windows) {
        for var in ["ProgramFiles", "LOCALAPPDATA"] {
            if let Some(base) = std::env::var_os(var) {
                dirs.push(PathBuf::from(&base).join("ffmpeg").join("bin"));
            }
        }
        if let Some(profile) = std::env::var_os("USERPROFILE") {
            dirs.push(PathBuf::from(profile).join("scoop").join("shims"));
        }
        if let Some(data) = std::env::var_os("ProgramData") {
            dirs.push(PathBuf::from(data).join("chocolatey").join("bin"));
        }
    }
    dirs
}

/// Runs `<binary> -hide_banner -version` with a timeout and returns stdout.
fn probe(binary: &Path) -> Result<String, String> {
    let mut command = Command::new(binary);
    command
        .args(["-hide_banner", "-version"])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }

    let mut child = command
        .spawn()
        .map_err(|e| format!("The binary could not be started: {e}"))?;
    let mut stdout = child
        .stdout
        .take()
        .ok_or("No output stream was available.")?;
    // Read on a helper thread so a chatty process cannot fill the pipe and block.
    let reader = std::thread::spawn(move || {
        let mut buf = String::new();
        stdout.read_to_string(&mut buf).map(|_| buf)
    });

    let deadline = Instant::now() + PROBE_TIMEOUT;
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if Instant::now() >= deadline => {
                convertx_core::process::kill_tree_and_reap(&mut child);
                return Err("The binary did not respond within 5 seconds.".to_owned());
            }
            Ok(None) => std::thread::sleep(Duration::from_millis(20)),
            Err(e) => return Err(format!("Could not wait for the process: {e}")),
        }
    };
    let output = reader
        .join()
        .map_err(|_| "Reading process output failed.".to_owned())?
        .map_err(|e| format!("Reading process output failed: {e}"))?;
    if !status.success() {
        return Err(format!("The binary exited with {status}."));
    }
    Ok(output)
}

/// Extracts `8.1.2` from `ffmpeg version 8.1.2 Copyright …`.
pub fn parse_version(output: &str, binary: &str) -> Option<String> {
    let prefix = format!("{binary} version ");
    output
        .lines()
        .find_map(|line| line.strip_prefix(&prefix))
        .and_then(|rest| rest.split_whitespace().next())
        .filter(|v| !v.is_empty())
        .map(str::to_owned)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_release_and_git_versions() {
        let release =
            "ffmpeg version 8.1.2 Copyright (c) 2000-2026 the FFmpeg developers\nbuilt with clang";
        assert_eq!(parse_version(release, "ffmpeg").as_deref(), Some("8.1.2"));
        let git = "ffprobe version N-118000-g1234abcd Copyright (c) 2007-2026";
        assert_eq!(
            parse_version(git, "ffprobe").as_deref(),
            Some("N-118000-g1234abcd")
        );
        assert_eq!(parse_version("something else", "ffmpeg"), None);
        assert_eq!(parse_version(release, "ffprobe"), None);
    }

    #[cfg(unix)]
    fn fake_binary(dir: &Path, name: &str, script: &str) -> PathBuf {
        use std::os::unix::fs::PermissionsExt;
        let path = dir.join(name);
        std::fs::write(&path, format!("#!/bin/sh\n{script}\n")).unwrap();
        std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o755)).unwrap();
        path
    }

    #[cfg(unix)]
    #[test]
    fn bundled_binary_is_verified_by_execution() {
        let dir = tempfile::tempdir().unwrap();
        fake_binary(
            dir.path(),
            "ffmpeg",
            r#"echo "ffmpeg version 9.9.9 Copyright"; echo "configuration: --enable-gpl""#,
        );
        let status = check(DependencyKind::Ffmpeg, Some(dir.path()));
        assert!(status.available);
        assert_eq!(status.version.as_deref(), Some("9.9.9"));
        assert_eq!(status.source, Some(DependencySource::Bundled));
        assert!(status.gpl_enabled);
        assert!(!status.nonfree_enabled);
    }

    #[cfg(unix)]
    #[test]
    fn failing_binary_is_reported_with_a_problem() {
        let dir = tempfile::tempdir().unwrap();
        let fake = fake_binary(dir.path(), "ffprobe", "exit 3");
        assert!(probe(&fake).unwrap_err().contains("exited"));
    }

    #[cfg(unix)]
    #[test]
    fn hung_binary_times_out() {
        let dir = tempfile::tempdir().unwrap();
        let fake = fake_binary(dir.path(), "ffprobe", "sleep 30");
        let started = Instant::now();
        assert!(probe(&fake).unwrap_err().contains("did not respond"));
        assert!(started.elapsed() < Duration::from_secs(10));
    }
}

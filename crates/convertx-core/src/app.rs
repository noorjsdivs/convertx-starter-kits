//! Application identity reported to the frontend.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

pub const APP_NAME: &str = "ConvertX";
pub const APP_TAGLINE: &str = "Convert anything. Anywhere. Privately.";

/// Static facts about the running build. Populated by the desktop shell, which
/// knows the framework version; the core crate stays framework-independent.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct AppInfo {
    pub name: String,
    pub tagline: String,
    pub version: String,
    /// Operating system family: `macos`, `windows`, `linux`, …
    pub os: String,
    /// CPU architecture: `aarch64`, `x86_64`, …
    pub arch: String,
    pub debug_build: bool,
    pub tauri_version: String,
}

impl AppInfo {
    /// Builds the info for the current process.
    pub fn current(version: &str, tauri_version: &str) -> Self {
        Self {
            name: APP_NAME.to_owned(),
            tagline: APP_TAGLINE.to_owned(),
            version: version.to_owned(),
            os: std::env::consts::OS.to_owned(),
            arch: std::env::consts::ARCH.to_owned(),
            debug_build: cfg!(debug_assertions),
            tauri_version: tauri_version.to_owned(),
        }
    }
}

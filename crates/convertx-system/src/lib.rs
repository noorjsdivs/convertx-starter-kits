//! # convertx-system
//!
//! Host-facing utilities that the processing crates and the desktop shell
//! share: system resource snapshots and discovery of external tools such as
//! FFmpeg. Like `convertx-core`, this crate has no Tauri dependency.

pub mod dependencies;
pub mod system;

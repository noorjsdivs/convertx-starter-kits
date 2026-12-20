//! # convertx-core
//!
//! The framework-independent heart of ConvertX. This crate has **no**
//! dependency on Tauri: it defines the domain types, stable error codes and
//! safe file inspection that every other crate and the desktop shell build on.
//!
//! Types that cross the IPC boundary derive [`ts_rs::TS`]; running
//! `cargo test --workspace` regenerates their TypeScript definitions in
//! `src/types/bindings/`, which keeps the frontend contract in sync.

pub mod app;
pub mod error;
pub mod format;
pub mod inspect;
pub mod output;
pub mod process;
pub mod task;

pub use error::{AppError, AppResult, ErrorCode};

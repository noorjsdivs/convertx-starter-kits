//! Structured, IPC-safe errors.
//!
//! Every error that crosses the Rust ↔ frontend boundary is an [`AppError`]
//! carrying a stable [`ErrorCode`]. The frontend switches on the code (never on
//! the message text), so messages can be reworded or localized freely.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Stable, machine-readable error codes. Serialized as `SCREAMING_SNAKE_CASE`.
///
/// Adding a variant is backwards compatible; renaming or removing one is a
/// breaking change to the IPC contract (see `docs/IPC_CONTRACT.md`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, TS)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
#[ts(export)]
pub enum ErrorCode {
    InvalidInput,
    UnsupportedFormat,
    InvalidConfiguration,
    FileNotFound,
    PermissionDenied,
    InsufficientDiskSpace,
    MissingDependency,
    ProcessingFailed,
    Cancelled,
    ResourceLimitExceeded,
    OutputCollision,
    Internal,
}

/// An error suitable for returning from a Tauri command.
///
/// * `message` is short, user-facing and free of absolute paths.
/// * `detail` is optional diagnostic context for the "details" disclosure in
///   the UI and for logs. It must never contain secrets or file contents.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS, thiserror::Error)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
#[error("{code:?}: {message}")]
pub struct AppError {
    pub code: ErrorCode,
    pub message: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub detail: Option<String>,
}

impl AppError {
    pub fn new(code: ErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
            detail: None,
        }
    }

    #[must_use]
    pub fn with_detail(mut self, detail: impl Into<String>) -> Self {
        self.detail = Some(detail.into());
        self
    }

    pub fn invalid_input(message: impl Into<String>) -> Self {
        Self::new(ErrorCode::InvalidInput, message)
    }

    pub fn internal(message: impl Into<String>) -> Self {
        Self::new(ErrorCode::Internal, message)
    }

    /// Maps an I/O error to the closest stable code.
    ///
    /// `subject` names what was being accessed (e.g. a file name, never a full
    /// path) so the message stays useful without leaking directory layout.
    pub fn from_io(err: &std::io::Error, subject: &str) -> Self {
        use std::io::ErrorKind;
        let (code, message) = match err.kind() {
            ErrorKind::NotFound => (
                ErrorCode::FileNotFound,
                format!("“{subject}” could not be found."),
            ),
            ErrorKind::PermissionDenied => (
                ErrorCode::PermissionDenied,
                format!("ConvertX does not have permission to access “{subject}”."),
            ),
            ErrorKind::StorageFull => (
                ErrorCode::InsufficientDiskSpace,
                "There is not enough free disk space to complete the operation.".to_owned(),
            ),
            ErrorKind::AlreadyExists => (
                ErrorCode::OutputCollision,
                format!("“{subject}” already exists."),
            ),
            _ => (
                ErrorCode::Internal,
                format!("Could not access “{subject}”."),
            ),
        };
        Self::new(code, message).with_detail(err.to_string())
    }
}

/// Convenience alias used throughout the ConvertX crates.
pub type AppResult<T> = Result<T, AppError>;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn error_codes_serialize_as_stable_strings() {
        let json = serde_json::to_string(&ErrorCode::MissingDependency).unwrap();
        assert_eq!(json, "\"MISSING_DEPENDENCY\"");
    }

    #[test]
    fn app_error_omits_empty_detail() {
        let json = serde_json::to_value(AppError::invalid_input("bad")).unwrap();
        assert_eq!(
            json,
            serde_json::json!({ "code": "INVALID_INPUT", "message": "bad" })
        );
    }

    #[test]
    fn io_errors_map_to_stable_codes() {
        let not_found = std::io::Error::from(std::io::ErrorKind::NotFound);
        assert_eq!(
            AppError::from_io(&not_found, "a.png").code,
            ErrorCode::FileNotFound
        );

        let denied = std::io::Error::from(std::io::ErrorKind::PermissionDenied);
        let err = AppError::from_io(&denied, "a.png");
        assert_eq!(err.code, ErrorCode::PermissionDenied);
        assert!(err.message.contains("a.png"));
    }
}

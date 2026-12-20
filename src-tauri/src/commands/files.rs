//! File inspection: what was dropped or picked, detected from content.

use std::path::PathBuf;

use convertx_core::inspect::{self, InspectLimits, InspectionReport};
use convertx_core::{AppError, ErrorCode};

use super::blocking;

/// Upper bound on paths accepted in a single request, independent of the
/// folder-expansion limit, to reject oversized IPC payloads early.
const MAX_REQUEST_PATHS: usize = 10_000;

/// Inspects dropped or picked files and folders (read-only).
#[tauri::command]
pub async fn inspect_files(paths: Vec<String>) -> Result<InspectionReport, AppError> {
    if paths.is_empty() {
        return Err(AppError::invalid_input("No files were provided."));
    }
    if paths.len() > MAX_REQUEST_PATHS {
        return Err(AppError::new(
            ErrorCode::ResourceLimitExceeded,
            format!("At most {MAX_REQUEST_PATHS} items can be added at once."),
        ));
    }
    let paths: Vec<PathBuf> = paths.into_iter().map(PathBuf::from).collect();
    blocking(move || inspect::inspect_paths(&paths, InspectLimits::default())).await
}

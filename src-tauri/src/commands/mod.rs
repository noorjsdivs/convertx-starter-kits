//! Typed Tauri commands. Each command validates its input, performs blocking
//! work off the async runtime and returns `Result<T, AppError>` so the
//! frontend always receives a structured error with a stable code.

pub mod files;
pub mod links;
pub mod system;

use convertx_core::{AppError, AppResult};
use tauri::{AppHandle, Manager};

use crate::state::AppState;

/// Runs blocking work on Tauri's blocking thread pool so commands never stall
/// the async runtime or the UI thread.
pub(crate) async fn blocking<T, F>(work: F) -> Result<T, AppError>
where
    T: Send + 'static,
    F: FnOnce() -> T + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|e| {
            AppError::internal("A background task failed unexpectedly.").with_detail(e.to_string())
        })
}

/// Runs `work` with the managed [`AppState`] on the blocking pool.
pub(crate) async fn with_state<T, F>(app: AppHandle, work: F) -> Result<T, AppError>
where
    T: Send + 'static,
    F: FnOnce(&AppState) -> AppResult<T> + Send + 'static,
{
    blocking(move || {
        let state = app
            .try_state::<AppState>()
            .ok_or_else(|| AppError::internal("ConvertX is still starting."))?;
        work(&state)
    })
    .await?
}

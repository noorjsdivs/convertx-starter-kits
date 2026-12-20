use convertx_core::AppError;
use convertx_core::app::AppInfo;
use convertx_system::dependencies::DependencyStatus;
use convertx_system::system::{self, SystemInfo};
use tauri::AppHandle;

use super::{blocking, with_state};
use crate::state::detect_dependencies;

#[tauri::command]
pub fn get_app_info(app: AppHandle) -> AppInfo {
    AppInfo::current(&app.package_info().version.to_string(), tauri::VERSION)
}

#[tauri::command]
pub async fn get_system_info() -> Result<SystemInfo, AppError> {
    blocking(system::snapshot).await?
}

/// Re-runs FFmpeg/FFprobe discovery.
#[tauri::command]
pub async fn check_processing_dependencies(
    app: AppHandle,
) -> Result<Vec<DependencyStatus>, AppError> {
    let handle = app.clone();
    blocking(move || detect_dependencies(&handle)).await?;
    with_state(app, |s| Ok(s.deps().statuses)).await
}

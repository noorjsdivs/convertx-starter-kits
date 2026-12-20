//! Application state owned by Tauri: the FFmpeg/FFprobe dependency status.
//! Built once in the `setup` hook.

use std::path::{Path, PathBuf};
use std::sync::RwLock;

use convertx_core::{AppError, AppResult};
use convertx_system::dependencies::{self, DependencyStatus};
use tauri::{AppHandle, Emitter, Manager};

/// Emitted when dependency detection (re)completes.
pub const DEPENDENCIES_EVENT: &str = "convertx://dependencies";

/// Dependency detection results.
#[derive(Debug, Clone, Default)]
pub struct DependencyState {
    pub statuses: Vec<DependencyStatus>,
    pub detecting: bool,
}

pub struct AppState {
    pub deps: RwLock<DependencyState>,
}

impl AppState {
    pub fn deps(&self) -> DependencyState {
        self.deps
            .read()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
            .clone()
    }
}

/// Registers the state and kicks off dependency detection in the background.
pub fn initialize(app: &AppHandle) -> AppResult<()> {
    app.manage(AppState {
        deps: RwLock::new(DependencyState {
            detecting: true,
            ..DependencyState::default()
        }),
    });
    let handle = app.clone();
    std::thread::Builder::new()
        .name("convertx-deps".into())
        .spawn(move || detect_dependencies(&handle))
        .map_err(|e| AppError::internal("Startup failed.").with_detail(e.to_string()))?;
    Ok(())
}

/// Folder next to the executable where bundled sidecars live.
pub fn bundle_dir() -> Option<PathBuf> {
    std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(Path::to_path_buf))
}

/// Locates FFmpeg/FFprobe, verifies them by running them, and publishes the
/// result. Blocking.
pub fn detect_dependencies(app: &AppHandle) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    {
        let mut deps = state
            .deps
            .write()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        deps.detecting = true;
    }
    let statuses = dependencies::check_all(bundle_dir().as_deref());
    {
        let mut deps = state
            .deps
            .write()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        *deps = DependencyState {
            statuses: statuses.clone(),
            detecting: false,
        };
    }
    let _ = app.emit(DEPENDENCIES_EVENT, &statuses);
}

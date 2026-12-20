//! Host resource information used for status display and worker sizing.

use convertx_core::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use sysinfo::{CpuRefreshKind, MemoryRefreshKind, RefreshKind, System};
use ts_rs::TS;

/// A snapshot of host resources. Deliberately excludes identifying data such
/// as host name or user name.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SystemInfo {
    pub os_name: String,
    pub os_version: String,
    pub arch: String,
    pub cpu_brand: String,
    pub logical_cores: u32,
    pub physical_cores: Option<u32>,
    #[ts(type = "number")]
    pub total_memory_bytes: u64,
    #[ts(type = "number")]
    pub available_memory_bytes: u64,
}

/// Collects a snapshot. Cheap (no CPU usage sampling), but blocking: call it
/// from a worker thread in async contexts.
pub fn snapshot() -> AppResult<SystemInfo> {
    let sys = System::new_with_specifics(
        RefreshKind::nothing()
            .with_cpu(CpuRefreshKind::nothing())
            .with_memory(MemoryRefreshKind::nothing().with_ram()),
    )
    .map_err(|e| {
        AppError::internal("System information is unavailable.").with_detail(e.to_string())
    })?;
    let logical_cores = std::thread::available_parallelism()
        .map_or(1, |n| u32::try_from(n.get()).unwrap_or(u32::MAX));

    Ok(SystemInfo {
        os_name: System::name().unwrap_or_else(|_| std::env::consts::OS.to_owned()),
        os_version: System::os_version().unwrap_or_default(),
        arch: std::env::consts::ARCH.to_owned(),
        cpu_brand: sys
            .cpus()
            .first()
            .map(|c| c.brand().trim().to_owned())
            .unwrap_or_default(),
        logical_cores,
        physical_cores: System::physical_core_count()
            .ok()
            .and_then(|n| u32::try_from(n).ok()),
        total_memory_bytes: sys.total_memory(),
        available_memory_bytes: sys.available_memory(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn snapshot_reports_plausible_values() {
        let info = snapshot().unwrap();
        assert!(info.logical_cores >= 1);
        assert!(info.total_memory_bytes > 0);
        assert!(info.available_memory_bytes <= info.total_memory_bytes);
        assert_eq!(info.arch, std::env::consts::ARCH);
    }
}

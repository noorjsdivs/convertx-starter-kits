//! Safe, read-only inspection of user-selected files and folders.
//!
//! Inspection never modifies anything and only reads the first
//! [`SNIFF_LEN`](crate::format::SNIFF_LEN) bytes of each file. Folders are
//! expanded with explicit depth and file-count limits, and symbolic links to
//! directories are not followed, so a dropped folder cannot cause unbounded
//! work or traverse outside the tree the user chose.

use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::error::{AppError, AppResult};
use crate::format::{FileFormat, MediaKind, SNIFF_LEN, detect_from_bytes};

/// Limits applied when expanding dropped folders.
#[derive(Debug, Clone, Copy)]
pub struct InspectLimits {
    /// Maximum number of files returned for a single request.
    pub max_files: usize,
    /// Maximum folder nesting depth below a dropped folder.
    pub max_depth: usize,
}

impl Default for InspectLimits {
    fn default() -> Self {
        Self {
            max_files: 2_000,
            max_depth: 8,
        }
    }
}

/// How the reported format was determined.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum DetectionSource {
    /// Identified from the file's content signature.
    Content,
    /// Content was not recognized; the extension was used as a hint only.
    Extension,
    /// Neither content nor extension identified a supported format.
    Unknown,
}

/// Metadata about a single inspected file.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct FileInspection {
    pub path: String,
    pub file_name: String,
    pub extension: Option<String>,
    #[ts(type = "number")]
    pub size_bytes: u64,
    /// Last modification time in milliseconds since the Unix epoch.
    #[ts(type = "number | null")]
    pub modified_at_ms: Option<u64>,
    pub format: Option<FileFormat>,
    pub media_kind: MediaKind,
    pub mime_type: Option<String>,
    pub detection: DetectionSource,
    /// True when the content signature disagrees with the file extension.
    pub extension_mismatch: bool,
}

/// Per-path result: one bad file never fails the whole request.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(tag = "status", rename_all = "camelCase")]
#[ts(export)]
pub enum InspectionOutcome {
    Ok { file: FileInspection },
    Error { path: String, error: AppError },
}

/// Result of inspecting a set of dropped or picked paths.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct InspectionReport {
    pub items: Vec<InspectionOutcome>,
    /// True when folder expansion stopped at [`InspectLimits::max_files`].
    pub truncated: bool,
}

/// Inspects every path, expanding folders within `limits`.
pub fn inspect_paths(paths: &[PathBuf], limits: InspectLimits) -> InspectionReport {
    let mut items = Vec::new();
    let mut truncated = false;

    for path in paths {
        if items.len() >= limits.max_files {
            truncated = true;
            break;
        }
        if let Err(error) = validate_input_path(path) {
            items.push(InspectionOutcome::Error {
                path: path.to_string_lossy().into_owned(),
                error,
            });
            continue;
        }
        match fs::metadata(path) {
            Ok(meta) if meta.is_dir() => {
                truncated |= collect_dir(path, 0, limits, &mut items);
            }
            Ok(_) => items.push(outcome_for(path)),
            Err(err) => items.push(InspectionOutcome::Error {
                path: path.to_string_lossy().into_owned(),
                error: AppError::from_io(&err, &display_name(path)),
            }),
        }
    }

    InspectionReport { items, truncated }
}

/// Rejects relative paths and parent-directory components. Paths come from
/// native pickers or drag-and-drop and are always absolute; anything else
/// indicates a malformed or malicious IPC request.
pub fn validate_input_path(path: &Path) -> AppResult<()> {
    if path.as_os_str().is_empty() {
        return Err(AppError::invalid_input("An empty path was provided."));
    }
    if !path.is_absolute() {
        return Err(AppError::invalid_input(
            "Only absolute file paths are accepted.",
        ));
    }
    if path
        .components()
        .any(|c| matches!(c, std::path::Component::ParentDir))
    {
        return Err(AppError::invalid_input(
            "Paths containing “..” are not accepted.",
        ));
    }
    Ok(())
}

/// Inspects a single file.
pub fn inspect_file(path: &Path) -> AppResult<FileInspection> {
    validate_input_path(path)?;
    let name = display_name(path);
    let meta = fs::metadata(path).map_err(|e| AppError::from_io(&e, &name))?;
    if !meta.is_file() {
        return Err(AppError::invalid_input(format!(
            "“{name}” is not a regular file."
        )));
    }

    let mut head = [0u8; SNIFF_LEN];
    let read = File::open(path)
        .and_then(|mut f| read_up_to(&mut f, &mut head))
        .map_err(|e| AppError::from_io(&e, &name))?;

    let extension = path
        .extension()
        .map(|e| e.to_string_lossy().to_ascii_lowercase());
    let by_content = detect_from_bytes(&head[..read]);
    let by_extension = extension.as_deref().and_then(FileFormat::from_extension);

    let (format, detection) = match (by_content, by_extension) {
        (Some(f), _) => (Some(f), DetectionSource::Content),
        (None, Some(f)) => (Some(f), DetectionSource::Extension),
        (None, None) => (None, DetectionSource::Unknown),
    };
    let extension_mismatch = match (by_content, extension.as_deref()) {
        (Some(f), Some(ext)) => !f.matches_extension(ext),
        _ => false,
    };

    Ok(FileInspection {
        path: path.to_string_lossy().into_owned(),
        file_name: name,
        extension,
        size_bytes: meta.len(),
        modified_at_ms: meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| u64::try_from(d.as_millis()).unwrap_or(u64::MAX)),
        format,
        media_kind: format.map_or(MediaKind::Unknown, FileFormat::media_kind),
        mime_type: format.map(|f| f.mime_type().to_owned()),
        detection,
        extension_mismatch,
    })
}

fn outcome_for(path: &Path) -> InspectionOutcome {
    match inspect_file(path) {
        Ok(file) => InspectionOutcome::Ok { file },
        Err(error) => InspectionOutcome::Error {
            path: path.to_string_lossy().into_owned(),
            error,
        },
    }
}

/// Returns `true` if the file limit was hit.
fn collect_dir(
    dir: &Path,
    depth: usize,
    limits: InspectLimits,
    items: &mut Vec<InspectionOutcome>,
) -> bool {
    let entries = match fs::read_dir(dir) {
        Ok(entries) => entries,
        Err(err) => {
            items.push(InspectionOutcome::Error {
                path: dir.to_string_lossy().into_owned(),
                error: AppError::from_io(&err, &display_name(dir)),
            });
            return false;
        }
    };

    // Sort for deterministic ordering across platforms and filesystems.
    let mut entries: Vec<_> = entries.filter_map(Result::ok).collect();
    entries.sort_by_key(|e| e.file_name());

    for entry in entries {
        if items.len() >= limits.max_files {
            return true;
        }
        let name = entry.file_name();
        if name.to_string_lossy().starts_with('.') {
            continue; // Skip hidden files such as .DS_Store.
        }
        // `file_type` does not follow symlinks, so linked folders are skipped.
        let Ok(file_type) = entry.file_type() else {
            continue;
        };
        let path = entry.path();
        if file_type.is_dir() {
            if depth < limits.max_depth && collect_dir(&path, depth + 1, limits, items) {
                return true;
            }
        } else if file_type.is_file() || (file_type.is_symlink() && path.is_file()) {
            items.push(outcome_for(&path));
        }
    }
    false
}

fn read_up_to(reader: &mut impl Read, buf: &mut [u8]) -> std::io::Result<usize> {
    let mut filled = 0;
    while filled < buf.len() {
        match reader.read(&mut buf[filled..]) {
            Ok(0) => break,
            Ok(n) => filled += n,
            Err(e) if e.kind() == std::io::ErrorKind::Interrupted => {}
            Err(e) => return Err(e),
        }
    }
    Ok(filled)
}

/// File name only, never the full path, for use in user-facing messages.
pub fn display_name(path: &Path) -> String {
    path.file_name().map_or_else(
        || path.to_string_lossy().into_owned(),
        |n| n.to_string_lossy().into_owned(),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::ErrorCode;
    use std::io::Write;

    fn write(dir: &Path, name: &str, bytes: &[u8]) -> PathBuf {
        let path = dir.join(name);
        File::create(&path).unwrap().write_all(bytes).unwrap();
        path
    }

    const PNG: &[u8] = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR";

    #[test]
    fn inspects_by_content_not_extension() {
        let dir = tempfile::tempdir().unwrap();
        let path = write(dir.path(), "actually-png.jpg", PNG);
        let info = inspect_file(&path).unwrap();
        assert_eq!(info.format, Some(FileFormat::Png));
        assert_eq!(info.detection, DetectionSource::Content);
        assert!(info.extension_mismatch);
        assert_eq!(info.media_kind, MediaKind::Image);
        assert_eq!(info.size_bytes, PNG.len() as u64);
    }

    #[test]
    fn falls_back_to_extension_and_flags_unknown() {
        let dir = tempfile::tempdir().unwrap();
        let hinted = inspect_file(&write(dir.path(), "clip.mov", b"\0\0\0\x08wide")).unwrap();
        assert_eq!(hinted.format, Some(FileFormat::Mov));
        assert_eq!(hinted.detection, DetectionSource::Extension);

        let unknown = inspect_file(&write(dir.path(), "notes.txt", b"hello")).unwrap();
        assert_eq!(unknown.format, None);
        assert_eq!(unknown.media_kind, MediaKind::Unknown);
        assert_eq!(unknown.detection, DetectionSource::Unknown);
    }

    #[test]
    fn handles_unicode_and_spaces_in_names() {
        let dir = tempfile::tempdir().unwrap();
        let path = write(dir.path(), "Résumé photo 写真.png", PNG);
        let info = inspect_file(&path).unwrap();
        assert_eq!(info.file_name, "Résumé photo 写真.png");
    }

    #[test]
    fn empty_files_are_inspected_without_error() {
        let dir = tempfile::tempdir().unwrap();
        let info = inspect_file(&write(dir.path(), "empty.png", b"")).unwrap();
        assert_eq!(info.size_bytes, 0);
        assert_eq!(info.detection, DetectionSource::Extension);
    }

    #[test]
    fn rejects_relative_and_traversal_paths() {
        assert_eq!(
            inspect_file(Path::new("relative.png")).unwrap_err().code,
            ErrorCode::InvalidInput
        );
        let dir = tempfile::tempdir().unwrap();
        let sneaky = dir.path().join("a").join("..").join("b.png");
        assert_eq!(
            inspect_file(&sneaky).unwrap_err().code,
            ErrorCode::InvalidInput
        );
    }

    #[test]
    fn missing_files_report_file_not_found_per_item() {
        let dir = tempfile::tempdir().unwrap();
        let good = write(dir.path(), "a.png", PNG);
        let missing = dir.path().join("missing.png");
        let report = inspect_paths(&[good, missing], InspectLimits::default());
        assert_eq!(report.items.len(), 2);
        assert!(matches!(report.items[0], InspectionOutcome::Ok { .. }));
        match &report.items[1] {
            InspectionOutcome::Error { error, .. } => {
                assert_eq!(error.code, ErrorCode::FileNotFound)
            }
            other => panic!("expected error, got {other:?}"),
        }
    }

    #[test]
    fn expands_folders_skipping_hidden_files_within_limits() {
        let dir = tempfile::tempdir().unwrap();
        let nested = dir.path().join("nested");
        fs::create_dir(&nested).unwrap();
        write(dir.path(), "b.png", PNG);
        write(dir.path(), ".DS_Store", b"junk");
        write(&nested, "a.pdf", b"%PDF-1.7");

        let report = inspect_paths(&[dir.path().to_path_buf()], InspectLimits::default());
        assert!(!report.truncated);
        let names: Vec<_> = report
            .items
            .iter()
            .filter_map(|o| match o {
                InspectionOutcome::Ok { file } => Some(file.file_name.as_str()),
                InspectionOutcome::Error { .. } => None,
            })
            .collect();
        assert_eq!(names, ["b.png", "a.pdf"]);

        let shallow = inspect_paths(
            &[dir.path().to_path_buf()],
            InspectLimits {
                max_files: 10,
                max_depth: 0,
            },
        );
        assert_eq!(
            shallow.items.len(),
            1,
            "depth 0 must not descend into subfolders"
        );

        let capped = inspect_paths(
            &[dir.path().to_path_buf()],
            InspectLimits {
                max_files: 1,
                max_depth: 8,
            },
        );
        assert_eq!(capped.items.len(), 1);
        assert!(capped.truncated);
    }

    #[cfg(unix)]
    #[test]
    fn does_not_follow_symlinked_directories() {
        let dir = tempfile::tempdir().unwrap();
        let outside = tempfile::tempdir().unwrap();
        write(outside.path(), "secret.png", PNG);
        std::os::unix::fs::symlink(outside.path(), dir.path().join("link")).unwrap();

        let report = inspect_paths(&[dir.path().to_path_buf()], InspectLimits::default());
        assert!(report.items.is_empty());
    }
}

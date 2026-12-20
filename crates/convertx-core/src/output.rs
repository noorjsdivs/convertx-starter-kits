//! Safe output management: destination planning, filename templates,
//! collision handling and atomic finalization.
//!
//! Every engine writes into a [`StagedOutput`] — a hidden temporary file in the
//! destination folder — and only calls [`StagedOutput::finalize`] once the
//! result is complete and verified. A failed or cancelled job therefore never
//! leaves a half-written file behind, and an original file is never replaced.

use std::fs;
use std::path::{Component, Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tempfile::NamedTempFile;
use ts_rs::TS;

use crate::error::{AppError, AppResult, ErrorCode};
use crate::inspect::{display_name, validate_input_path};

/// Maximum length, in bytes, of a generated file stem.
const MAX_STEM_BYTES: usize = 180;
/// Upper bound on "name (n)" attempts when renaming around collisions.
const MAX_RENAME_ATTEMPTS: u32 = 10_000;

/// What to do when the destination file already exists.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum CollisionStrategy {
    /// Append " (1)", " (2)", … until the name is free. The default.
    Rename,
    /// Leave the existing file alone and skip this output.
    Skip,
    /// Replace the existing file. The UI only offers this after explicit
    /// confirmation; source files are never replaced regardless.
    Overwrite,
}

/// Where and how outputs are written. Shared by every tool.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct OutputSettings {
    /// Absolute destination folder. `None` saves beside each original.
    pub directory: Option<String>,
    /// File name template without extension. Tokens: `{name}` original name,
    /// `{n}` 1-based sequence number, `{nnn}` zero-padded sequence, `{date}`
    /// (YYYY-MM-DD), `{format}` output format, `{tool}` tool label.
    pub filename_template: String,
    pub collision: CollisionStrategy,
    /// When set (and `directory` is set), inputs located below this folder keep
    /// their relative sub-folder inside `directory`.
    #[serde(default)]
    pub preserve_structure_root: Option<String>,
}

impl Default for OutputSettings {
    fn default() -> Self {
        Self {
            directory: None,
            filename_template: "{name}".to_owned(),
            collision: CollisionStrategy::Rename,
            preserve_structure_root: None,
        }
    }
}

/// Values substituted into the filename template for one output.
#[derive(Debug, Clone, Copy)]
pub struct NameContext<'a> {
    /// Original file stem (or a document name for combined outputs).
    pub name: &'a str,
    /// 1-based position of the input within the batch.
    pub index: usize,
    /// Lowercase output format label, e.g. `webp`.
    pub format: &'a str,
    /// Short tool label, e.g. `converted`.
    pub tool: &'a str,
}

impl OutputSettings {
    /// Validates the settings before any job is created.
    pub fn validate(&self) -> AppResult<()> {
        if let Some(dir) = &self.directory {
            let dir = Path::new(dir);
            validate_input_path(dir)?;
            if !dir.is_dir() {
                return Err(AppError::new(
                    ErrorCode::InvalidConfiguration,
                    "The output folder does not exist.",
                )
                .with_detail(display_name(dir)));
            }
        }
        if let Some(root) = &self.preserve_structure_root {
            validate_input_path(Path::new(root))?;
        }
        // Render with sample values to reject templates that produce nothing.
        render_stem(
            &self.filename_template,
            NameContext {
                name: "sample",
                index: 1,
                format: "png",
                tool: "converted",
            },
        )?;
        Ok(())
    }

    /// Folder an output for `input` goes to.
    pub fn destination_dir(&self, input: &Path) -> AppResult<PathBuf> {
        let Some(dir) = &self.directory else {
            return input
                .parent()
                .map(Path::to_path_buf)
                .ok_or_else(|| AppError::invalid_input("The input file has no parent folder."));
        };
        let base = PathBuf::from(dir);
        let Some(root) = &self.preserve_structure_root else {
            return Ok(base);
        };
        let relative_parent = input
            .parent()
            .and_then(|parent| parent.strip_prefix(root).ok())
            .filter(|rel| rel.components().all(|c| matches!(c, Component::Normal(_))));
        Ok(match relative_parent {
            Some(rel) => base.join(rel),
            None => base,
        })
    }

    /// Plans the final path for one output (before collision handling).
    ///
    /// `suffix` is appended to the rendered stem for multi-output jobs (for
    /// example `-page-003`) and must already be filename-safe.
    pub fn plan(
        &self,
        input: &Path,
        ctx: NameContext<'_>,
        suffix: &str,
        extension: &str,
    ) -> AppResult<PathBuf> {
        let dir = self.destination_dir(input)?;
        let stem = render_stem(&self.filename_template, ctx)?;
        let stem = sanitize_component(&format!("{stem}{suffix}"))?;
        Ok(dir.join(with_extension(&stem, extension)))
    }
}

/// Renders the template and sanitizes the result into a safe file stem.
pub fn render_stem(template: &str, ctx: NameContext<'_>) -> AppResult<String> {
    if template.len() > 512 {
        return Err(AppError::new(
            ErrorCode::InvalidConfiguration,
            "The filename template is too long.",
        ));
    }
    let rendered = template
        .replace("{name}", ctx.name)
        .replace("{nnn}", &format!("{:03}", ctx.index))
        .replace("{n}", &ctx.index.to_string())
        .replace("{date}", &today_iso())
        .replace("{format}", ctx.format)
        .replace("{tool}", ctx.tool);
    sanitize_component(&rendered)
}

/// Makes `raw` safe as a single path component on every platform: removes
/// separators, control and reserved characters, trims trailing dots/spaces,
/// avoids Windows device names and bounds the length.
pub fn sanitize_component(raw: &str) -> AppResult<String> {
    let mut out: String = raw
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            c if c.is_control() => '_',
            c => c,
        })
        .collect();
    // Never produce a hidden file or a relative component.
    while out.starts_with('.') {
        out.remove(0);
    }
    let trimmed_len = out.trim_end_matches(['.', ' ']).len();
    out.truncate(trimmed_len);
    let out = out.trim_start().to_owned();
    let mut out = truncate_utf8(&out, MAX_STEM_BYTES).to_owned();
    if out.is_empty() {
        return Err(AppError::new(
            ErrorCode::InvalidConfiguration,
            "The filename template produced an empty name.",
        ));
    }
    const RESERVED: [&str; 22] = [
        "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
        "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
    ];
    if RESERVED.iter().any(|r| r.eq_ignore_ascii_case(&out)) {
        out.push('_');
    }
    Ok(out)
}

fn truncate_utf8(s: &str, max: usize) -> &str {
    if s.len() <= max {
        return s;
    }
    let mut end = max;
    while !s.is_char_boundary(end) {
        end -= 1;
    }
    &s[..end]
}

fn with_extension(stem: &str, extension: &str) -> String {
    if extension.is_empty() {
        stem.to_owned()
    } else {
        format!("{stem}.{extension}")
    }
}

/// The file stem of `path` as a lossy UTF-8 string.
pub fn file_stem(path: &Path) -> String {
    path.file_stem()
        .map_or_else(|| "output".to_owned(), |s| s.to_string_lossy().into_owned())
}

/// Today's date as `YYYY-MM-DD` (UTC), without a date-time dependency.
pub fn today_iso() -> String {
    let days = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs() / 86_400);
    let (y, m, d) = civil_from_days(i64::try_from(days).unwrap_or(0));
    format!("{y:04}-{m:02}-{d:02}")
}

/// Howard Hinnant's days-to-civil algorithm (proleptic Gregorian calendar).
fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = u32::try_from(doy - (153 * mp + 2) / 5 + 1).unwrap_or(1);
    let m = u32::try_from(if mp < 10 { mp + 3 } else { mp - 9 }).unwrap_or(1);
    (if m <= 2 { y + 1 } else { y }, m, d)
}

/// Result of finalizing one output.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Finalized {
    Written(PathBuf),
    /// The destination existed and the strategy was [`CollisionStrategy::Skip`].
    Skipped(PathBuf),
}

/// A temporary file in the destination folder that becomes the real output
/// only on [`finalize`](Self::finalize). Dropping it deletes the temp file.
#[derive(Debug)]
pub struct StagedOutput {
    /// Always `Some` until `finalize` takes it or `drop` deletes it.
    temp: Option<NamedTempFile>,
    target: PathBuf,
}

impl Drop for StagedOutput {
    fn drop(&mut self) {
        if let Some(temp) = self.temp.take() {
            remove_abandoned(temp);
        }
    }
}

/// Deletes a temp file that will never become an output.
///
/// On Windows an open file can't be deleted, and a process that was just
/// killed (FFmpeg after a cancel) can hold its output open for a moment
/// longer. So a failed delete is retried for up to 3 seconds before giving
/// up (a leftover hidden `.convertx-*` file is harmless). On macOS and Linux
/// the first attempt succeeds.
fn remove_abandoned(temp: NamedTempFile) {
    let path = temp.path().to_path_buf();
    if temp.close().is_ok() {
        return;
    }
    for _ in 0..30 {
        std::thread::sleep(std::time::Duration::from_millis(100));
        match fs::remove_file(&path) {
            Ok(()) => return,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => return,
            Err(_) => {}
        }
    }
}

impl StagedOutput {
    /// Creates the destination folder if needed and a hidden temp file in it.
    /// Staging in the same folder keeps the final rename atomic.
    pub fn new(target: PathBuf) -> AppResult<Self> {
        let dir = target
            .parent()
            .ok_or_else(|| AppError::invalid_input("The output path has no parent folder."))?;
        fs::create_dir_all(dir).map_err(|e| AppError::from_io(&e, &display_name(dir)))?;
        let extension = target
            .extension()
            .map(|e| format!(".{}", e.to_string_lossy()))
            .unwrap_or_default();
        let temp = tempfile::Builder::new()
            .prefix(".convertx-")
            .suffix(&extension)
            .tempfile_in(dir)
            .map_err(|e| AppError::from_io(&e, &display_name(dir)))?;
        Ok(Self {
            temp: Some(temp),
            target,
        })
    }

    /// Path processing code writes to.
    pub fn path(&self) -> &Path {
        // `temp` is only taken by `finalize` (which consumes `self`) and `drop`.
        self.temp
            .as_ref()
            .map_or(self.target.as_path(), NamedTempFile::path)
    }

    /// Planned final path (before collision renaming).
    pub fn target(&self) -> &Path {
        &self.target
    }

    /// Moves the finished temp file into place according to `strategy`.
    ///
    /// `protected` lists source files that must never be replaced, even with
    /// [`CollisionStrategy::Overwrite`].
    pub fn finalize(
        mut self,
        strategy: CollisionStrategy,
        protected: &[&Path],
    ) -> AppResult<Finalized> {
        let Some(temp) = self.temp.take() else {
            return Err(AppError::internal("The output was already finalized."));
        };
        let target = std::mem::take(&mut self.target);
        let size = fs::metadata(temp.path())
            .map_err(|e| AppError::from_io(&e, "temporary output"))?
            .len();
        if size == 0 {
            return Err(AppError::new(
                ErrorCode::ProcessingFailed,
                "The output was empty, so it was discarded.",
            ));
        }
        // Temp files are created owner-only (0600); the finished output gets
        // ordinary document permissions like any file the user saves.
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = fs::set_permissions(temp.path(), fs::Permissions::from_mode(0o644));
        }
        if is_protected(&target, protected) {
            return finalize_renamed(temp, &target);
        }
        match strategy {
            CollisionStrategy::Overwrite => {
                temp.persist(&target)
                    .map_err(|e| AppError::from_io(&e.error, &display_name(&target)))?;
                Ok(Finalized::Written(target))
            }
            CollisionStrategy::Skip => match temp.persist_noclobber(&target) {
                Ok(_) => Ok(Finalized::Written(target)),
                Err(e) if e.error.kind() == std::io::ErrorKind::AlreadyExists => {
                    Ok(Finalized::Skipped(target))
                }
                Err(e) => Err(AppError::from_io(&e.error, &display_name(&target))),
            },
            CollisionStrategy::Rename => finalize_renamed(temp, &target),
        }
    }
}

fn is_protected(target: &Path, protected: &[&Path]) -> bool {
    let canonical_target = fs::canonicalize(target).ok();
    protected.iter().any(|p| {
        *p == target
            || canonical_target
                .as_ref()
                .is_some_and(|t| fs::canonicalize(p).ok().as_ref() == Some(t))
    })
}

fn finalize_renamed(mut temp: NamedTempFile, target: &Path) -> AppResult<Finalized> {
    let stem = file_stem(target);
    let extension = target
        .extension()
        .map(|e| e.to_string_lossy().into_owned())
        .unwrap_or_default();
    let dir = target.parent().unwrap_or_else(|| Path::new("."));
    for attempt in 0..MAX_RENAME_ATTEMPTS {
        let candidate = if attempt == 0 {
            target.to_path_buf()
        } else {
            dir.join(with_extension(&format!("{stem} ({attempt})"), &extension))
        };
        match temp.persist_noclobber(&candidate) {
            Ok(_) => return Ok(Finalized::Written(candidate)),
            Err(e) if e.error.kind() == std::io::ErrorKind::AlreadyExists => temp = e.file,
            Err(e) => return Err(AppError::from_io(&e.error, &display_name(&candidate))),
        }
    }
    Err(AppError::new(
        ErrorCode::OutputCollision,
        "No free output name could be found.",
    ))
}

/// A file produced by a job.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ProducedFile {
    pub path: String,
    #[ts(type = "number")]
    pub size_bytes: u64,
}

/// What a processing task produced. Engines return this; the job engine
/// stores it with the job record.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct TaskOutcome {
    pub outputs: Vec<ProducedFile>,
    /// Destinations left untouched because of [`CollisionStrategy::Skip`].
    pub skipped: Vec<String>,
    /// Non-fatal notes shown to the user, e.g. "Animation was flattened to
    /// the first frame." Never contains full paths.
    pub warnings: Vec<String>,
}

impl TaskOutcome {
    /// Records a finalized output.
    pub fn record(&mut self, finalized: Finalized) -> AppResult<()> {
        match finalized {
            Finalized::Written(path) => {
                let size_bytes = fs::metadata(&path)
                    .map_err(|e| AppError::from_io(&e, &display_name(&path)))?
                    .len();
                self.outputs.push(ProducedFile {
                    path: path.to_string_lossy().into_owned(),
                    size_bytes,
                });
            }
            Finalized::Skipped(path) => self.skipped.push(path.to_string_lossy().into_owned()),
        }
        Ok(())
    }

    pub fn warn(&mut self, message: impl Into<String>) {
        let message = message.into();
        if !self.warnings.contains(&message) {
            self.warnings.push(message);
        }
    }

    pub fn total_output_bytes(&self) -> u64 {
        self.outputs.iter().map(|o| o.size_bytes).sum()
    }
}

/// Whether `strategy` means an existing `target` should be skipped before any
/// processing starts (saves work for large batches).
pub fn should_skip_early(strategy: CollisionStrategy, target: &Path) -> bool {
    strategy == CollisionStrategy::Skip && target.exists()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn ctx(name: &str) -> NameContext<'_> {
        NameContext {
            name,
            index: 7,
            format: "webp",
            tool: "converted",
        }
    }

    #[test]
    fn renders_template_tokens() {
        let stem = render_stem("{name}-{tool}-{nnn}-{n}.{format}", ctx("photo")).unwrap();
        assert_eq!(stem, "photo-converted-007-7.webp");
        assert_eq!(render_stem("{date}", ctx("x")).unwrap().len(), 10);
    }

    #[test]
    fn sanitizes_traversal_and_reserved_names() {
        assert_eq!(
            sanitize_component("../../etc/passwd").unwrap(),
            "_.._etc_passwd"
        );
        assert_eq!(sanitize_component("a:b*c?").unwrap(), "a_b_c_");
        assert_eq!(sanitize_component("con").unwrap(), "con_");
        assert_eq!(sanitize_component("name. . ").unwrap(), "name");
        assert!(sanitize_component("...").is_err());
        assert!(sanitize_component("").is_err());
        let long = "é".repeat(200);
        assert!(sanitize_component(&long).unwrap().len() <= MAX_STEM_BYTES);
    }

    #[test]
    fn civil_dates_are_correct() {
        assert_eq!(civil_from_days(0), (1970, 1, 1));
        assert_eq!(civil_from_days(19_723), (2024, 1, 1));
        assert_eq!(civil_from_days(20_513), (2026, 3, 1));
    }

    #[test]
    fn plans_beside_original_or_in_directory_with_structure() {
        let dir = tempfile::tempdir().unwrap();
        let input = dir.path().join("in").join("sub").join("a.png");
        let mut settings = OutputSettings::default();
        let planned = settings.plan(&input, ctx("a"), "", "webp").unwrap();
        assert_eq!(planned, dir.path().join("in").join("sub").join("a.webp"));

        settings.directory = Some(dir.path().join("out").to_string_lossy().into_owned());
        settings.preserve_structure_root =
            Some(dir.path().join("in").to_string_lossy().into_owned());
        let planned = settings.plan(&input, ctx("a"), "-p1", "webp").unwrap();
        assert_eq!(
            planned,
            dir.path().join("out").join("sub").join("a-p1.webp")
        );
    }

    fn stage_with(target: &Path, bytes: &[u8]) -> StagedOutput {
        let staged = StagedOutput::new(target.to_path_buf()).unwrap();
        fs::File::create(staged.path())
            .unwrap()
            .write_all(bytes)
            .unwrap();
        staged
    }

    #[test]
    fn rename_strategy_never_overwrites() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("out.txt");
        fs::write(&target, b"existing").unwrap();
        let result = stage_with(&target, b"new")
            .finalize(CollisionStrategy::Rename, &[])
            .unwrap();
        assert_eq!(result, Finalized::Written(dir.path().join("out (1).txt")));
        assert_eq!(fs::read(&target).unwrap(), b"existing");
    }

    #[test]
    fn skip_and_overwrite_strategies() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("out.txt");
        fs::write(&target, b"existing").unwrap();
        assert!(should_skip_early(CollisionStrategy::Skip, &target));
        let skipped = stage_with(&target, b"new")
            .finalize(CollisionStrategy::Skip, &[])
            .unwrap();
        assert_eq!(skipped, Finalized::Skipped(target.clone()));
        assert_eq!(fs::read(&target).unwrap(), b"existing");

        stage_with(&target, b"new")
            .finalize(CollisionStrategy::Overwrite, &[])
            .unwrap();
        assert_eq!(fs::read(&target).unwrap(), b"new");
        // No temp files are left behind.
        assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 1);
    }

    #[test]
    fn overwrite_never_replaces_a_protected_source() {
        let dir = tempfile::tempdir().unwrap();
        let source = dir.path().join("photo.png");
        fs::write(&source, b"original").unwrap();
        let result = stage_with(&source, b"converted")
            .finalize(CollisionStrategy::Overwrite, &[&source])
            .unwrap();
        assert_eq!(result, Finalized::Written(dir.path().join("photo (1).png")));
        assert_eq!(fs::read(&source).unwrap(), b"original");
    }

    #[cfg(unix)]
    #[test]
    fn finalized_outputs_are_not_owner_only() {
        use std::os::unix::fs::PermissionsExt;
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("out.txt");
        let Finalized::Written(path) = stage_with(&target, b"x")
            .finalize(CollisionStrategy::Rename, &[])
            .unwrap()
        else {
            panic!("expected a written file");
        };
        let mode = fs::metadata(path).unwrap().permissions().mode() & 0o777;
        assert_eq!(mode, 0o644);
    }

    #[test]
    fn empty_outputs_are_rejected_and_cleaned_up() {
        let dir = tempfile::tempdir().unwrap();
        let staged = StagedOutput::new(dir.path().join("x.png")).unwrap();
        let err = staged.finalize(CollisionStrategy::Rename, &[]).unwrap_err();
        assert_eq!(err.code, ErrorCode::ProcessingFailed);
        assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 0);
    }

    #[test]
    fn validate_rejects_missing_directory() {
        // Built from a real temp dir so the path is absolute on every OS
        // (`/x/y` has no drive letter, so Windows rejects it earlier).
        let base = tempfile::tempdir().unwrap();
        let missing = base.path().join("definitely-not-here");
        let settings = OutputSettings {
            directory: Some(missing.to_string_lossy().into_owned()),
            ..OutputSettings::default()
        };
        assert_eq!(
            settings.validate().unwrap_err().code,
            ErrorCode::InvalidConfiguration
        );
    }
}

//! Cooperative cancellation and progress reporting shared by every engine.
//!
//! Processing code never talks to the UI directly. It receives a
//! [`TaskContext`] that can be polled for cancellation and fed with progress
//! fractions; the job engine decides how (and how often) progress reaches the
//! frontend.

use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

use crate::error::{AppError, AppResult, ErrorCode};

/// A cheap, cloneable cancellation flag.
#[derive(Debug, Clone, Default)]
pub struct CancelToken(Arc<AtomicBool>);

impl CancelToken {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn cancel(&self) {
        self.0.store(true, Ordering::SeqCst);
    }

    pub fn is_cancelled(&self) -> bool {
        self.0.load(Ordering::SeqCst)
    }
}

/// Receives progress updates. Implementations must be cheap: they may be
/// called many times per second (the job engine throttles before emitting).
pub trait ProgressSink: Send + Sync {
    /// `fraction` is clamped to `0.0..=1.0`; `stage` is a short label such as
    /// "Encoding" shown next to the progress bar.
    fn report(&self, fraction: f64, stage: &str);
}

/// A sink that ignores every update (tests, previews).
#[derive(Debug, Default, Clone, Copy)]
pub struct NoProgress;

impl ProgressSink for NoProgress {
    fn report(&self, _fraction: f64, _stage: &str) {}
}

/// Everything a processing function needs besides its own inputs.
#[derive(Clone)]
pub struct TaskContext {
    cancel: CancelToken,
    progress: Arc<dyn ProgressSink>,
}

impl std::fmt::Debug for TaskContext {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("TaskContext")
            .field("cancelled", &self.cancel.is_cancelled())
            .finish_non_exhaustive()
    }
}

impl TaskContext {
    pub fn new(cancel: CancelToken, progress: Arc<dyn ProgressSink>) -> Self {
        Self { cancel, progress }
    }

    /// A context that is never cancelled and discards progress.
    pub fn detached() -> Self {
        Self::new(CancelToken::new(), Arc::new(NoProgress))
    }

    pub fn cancel_token(&self) -> &CancelToken {
        &self.cancel
    }

    pub fn is_cancelled(&self) -> bool {
        self.cancel.is_cancelled()
    }

    /// Returns `Err(Cancelled)` once cancellation was requested. Call this
    /// between processing steps.
    pub fn checkpoint(&self) -> AppResult<()> {
        if self.is_cancelled() {
            Err(AppError::new(
                ErrorCode::Cancelled,
                "The job was cancelled.",
            ))
        } else {
            Ok(())
        }
    }

    pub fn progress(&self, fraction: f64, stage: &str) {
        let fraction = if fraction.is_finite() {
            fraction.clamp(0.0, 1.0)
        } else {
            0.0
        };
        self.progress.report(fraction, stage);
    }

    /// A context reporting into the `[start, end]` slice of this one. Used when
    /// a job has several sequential steps (e.g. per page, per input file).
    pub fn sub(&self, start: f64, end: f64) -> Self {
        Self {
            cancel: self.cancel.clone(),
            progress: Arc::new(SubProgress {
                parent: self.progress.clone(),
                start,
                span: (end - start).max(0.0),
            }),
        }
    }
}

struct SubProgress {
    parent: Arc<dyn ProgressSink>,
    start: f64,
    span: f64,
}

impl ProgressSink for SubProgress {
    fn report(&self, fraction: f64, stage: &str) {
        self.parent
            .report(self.start + self.span * fraction.clamp(0.0, 1.0), stage);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Mutex;

    #[derive(Default)]
    struct Recorder(Mutex<Vec<f64>>);
    impl ProgressSink for Recorder {
        fn report(&self, fraction: f64, _stage: &str) {
            self.0.lock().unwrap().push(fraction);
        }
    }

    #[test]
    fn checkpoint_fails_after_cancel() {
        let ctx = TaskContext::detached();
        assert!(ctx.checkpoint().is_ok());
        ctx.cancel_token().cancel();
        assert_eq!(ctx.checkpoint().unwrap_err().code, ErrorCode::Cancelled);
    }

    #[test]
    fn sub_contexts_map_into_parent_range_and_share_cancellation() {
        let rec = Arc::new(Recorder::default());
        let ctx = TaskContext::new(CancelToken::new(), rec.clone());
        let sub = ctx.sub(0.5, 1.0);
        sub.progress(0.5, "x");
        ctx.progress(2.0, "x");
        ctx.progress(f64::NAN, "x");
        assert_eq!(*rec.0.lock().unwrap(), vec![0.75, 1.0, 0.0]);
        ctx.cancel_token().cancel();
        assert!(sub.is_cancelled());
    }
}

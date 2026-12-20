//! Stopping external programs (FFmpeg, FFprobe) reliably on every platform.

use std::process::Child;

/// Kills `child` and everything it started, then waits for it so no zombie
/// process is left behind.
///
/// On Windows, package managers such as Chocolatey and Scoop install
/// `ffmpeg.exe` as a small launcher (a "shim") that starts the real FFmpeg as
/// its own child. Killing only the launcher would leave the real encoder
/// running, still writing its output and holding our pipes open. So on
/// Windows the whole process tree is ended first with the system's
/// `taskkill /T /F`. Elsewhere the child is killed directly.
pub fn kill_tree_and_reap(child: &mut Child) {
    #[cfg(windows)]
    kill_tree_windows(child.id());
    let _ = child.kill();
    let _ = child.wait();
}

#[cfg(windows)]
fn kill_tree_windows(pid: u32) {
    use std::os::windows::process::CommandExt;
    use std::process::{Command, Stdio};

    // Prevents a console window flashing while taskkill runs.
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    // Use the system copy explicitly rather than whatever is on PATH.
    let taskkill = std::env::var_os("SystemRoot").map_or_else(
        || std::path::PathBuf::from("taskkill"),
        |root| {
            std::path::PathBuf::from(root)
                .join("System32")
                .join("taskkill.exe")
        },
    );
    let _ = Command::new(taskkill)
        .args(["/PID", &pid.to_string(), "/T", "/F"])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .creation_flags(CREATE_NO_WINDOW)
        .status();
}

#[cfg(test)]
mod tests {
    use std::process::{Command, Stdio};
    use std::time::{Duration, Instant};

    use super::*;

    fn long_running() -> Command {
        if cfg!(windows) {
            let mut c = Command::new("ping");
            c.args(["-n", "30", "127.0.0.1"]);
            c
        } else {
            let mut c = Command::new("sleep");
            c.arg("30");
            c
        }
    }

    #[test]
    fn kills_a_running_process_quickly() {
        let mut child = long_running()
            .stdout(Stdio::null())
            .spawn()
            .expect("spawn a long-running process");
        let start = Instant::now();
        kill_tree_and_reap(&mut child);
        assert!(start.elapsed() < Duration::from_secs(5));
        assert!(
            child.try_wait().unwrap().is_some(),
            "the process was reaped"
        );
    }

    /// The Chocolatey/Scoop case: a launcher (`cmd`) starts the real worker
    /// (`ping`), which inherits our stdout pipe. Only killing the whole tree
    /// lets the pipe close, so reading it must finish quickly.
    #[cfg(windows)]
    #[test]
    fn kills_the_whole_tree_so_pipes_close() {
        use std::io::Read;

        let mut child = Command::new("cmd")
            .args(["/C", "ping -n 30 127.0.0.1"])
            .stdout(Stdio::piped())
            .spawn()
            .expect("spawn cmd");
        let mut stdout = child.stdout.take().expect("piped stdout");
        std::thread::sleep(Duration::from_millis(300));
        let start = Instant::now();
        kill_tree_and_reap(&mut child);
        let mut sink = Vec::new();
        let _ = stdout.read_to_end(&mut sink);
        assert!(
            start.elapsed() < Duration::from_secs(5),
            "the launcher's child kept the pipe open"
        );
    }
}

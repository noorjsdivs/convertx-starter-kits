//! ConvertX desktop shell.
//!
//! This crate is intentionally thin: it wires Tauri plugins, owns the
//! application state and registers typed commands that forward work to the
//! framework-independent `convertx-*` crates. No processing logic lives here.

mod commands;
// The native menu bar exists on macOS only; elsewhere this code would be dead.
#[cfg(target_os = "macos")]
mod menu;
mod state;

use tracing_subscriber::EnvFilter;
use tracing_subscriber::layer::SubscriberExt;
use tracing_subscriber::util::SubscriberInitExt;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    init_tracing();

    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(move |app| {
            state::initialize(app.handle())?;
            // The macOS menu bar is app-wide; Windows/Linux keep a clean title bar.
            #[cfg(target_os = "macos")]
            app.set_menu(menu::build(app.handle())?)?;
            Ok(())
        });
    #[cfg(target_os = "macos")]
    let builder = builder.on_menu_event(|app, event| menu::handle(app, event.id().as_ref()));

    let app = builder
        .invoke_handler(tauri::generate_handler![
            commands::system::get_app_info,
            commands::system::get_system_info,
            commands::system::check_processing_dependencies,
            commands::files::inspect_files,
            commands::links::open_link,
        ])
        .run(tauri::generate_context!());

    if let Err(err) = app {
        tracing::error!(error = %err, "ConvertX failed to start");
        std::process::exit(1);
    }
}

/// Logs to stderr. Defaults to `info` for ConvertX crates and `warn` for
/// dependencies; `RUST_LOG` overrides. File paths are never logged at `info`+.
fn init_tracing() {
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new("warn,convertx=info,convertx_app_lib=info"));
    let _ = tracing_subscriber::registry()
        .with(filter)
        .with(tracing_subscriber::fmt::layer().with_target(false))
        .try_init();
}

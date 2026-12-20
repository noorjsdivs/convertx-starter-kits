//! Native application menu (macOS menu bar).
//!
//! Every ConvertX item has an id prefixed with `cx:`; selecting it emits
//! [`MENU_EVENT`] with the id (without the prefix) and the UI performs the
//! action: navigate, open a picker, toggle the sidebar, switch theme, … The
//! menu never runs processing itself, so it cannot drift from the UI.
//!
//! On Windows and Linux the native title bar stays menu-free; the same actions
//! are reachable through the sidebar, the command palette and shortcuts.

use tauri::menu::{AboutMetadata, Menu, MenuBuilder, MenuItemBuilder, SubmenuBuilder};
use tauri::{AppHandle, Emitter, Runtime};

/// Event carrying the selected menu action id.
pub const MENU_EVENT: &str = "convertx://menu";
const PREFIX: &str = "cx:";

fn item<R: Runtime>(
    app: &AppHandle<R>,
    action: &str,
    label: &str,
    accelerator: Option<&str>,
) -> tauri::Result<tauri::menu::MenuItem<R>> {
    let builder = MenuItemBuilder::with_id(format!("{PREFIX}{action}"), label);
    match accelerator {
        Some(acc) => builder.accelerator(acc).build(app),
        None => builder.build(app),
    }
}

/// Builds the full menu bar.
pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let about = AboutMetadata {
        name: Some("ConvertX".into()),
        version: Some(app.package_info().version.to_string()),
        copyright: Some("© 2026 ReactBD · MIT License".into()),
        comments: Some("Convert anything. Anywhere. Privately.".into()),
        ..AboutMetadata::default()
    };
    let app_menu = SubmenuBuilder::new(app, "ConvertX")
        .about(Some(about))
        .separator()
        .item(&item(
            app,
            "nav:/settings/",
            "Settings…",
            Some("CmdOrCtrl+,"),
        )?)
        .separator()
        .services()
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .quit()
        .build()?;

    let file = SubmenuBuilder::new(app, "File")
        .item(&item(app, "add-files", "Add Files…", Some("CmdOrCtrl+O"))?)
        .item(&item(
            app,
            "add-folder",
            "Add Folder…",
            Some("CmdOrCtrl+Shift+O"),
        )?)
        .separator()
        .item(&item(app, "clear-files", "Clear File List", None)?)
        .separator()
        .close_window()
        .build()?;

    let edit = SubmenuBuilder::new(app, "Edit")
        .undo()
        .redo()
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;

    let theme = SubmenuBuilder::new(app, "Theme")
        .item(&item(
            app,
            "theme:toggle",
            "Toggle Dark and Light",
            Some("CmdOrCtrl+Shift+L"),
        )?)
        .separator()
        .item(&item(app, "theme:dark", "Dark", None)?)
        .item(&item(app, "theme:light", "Light", None)?)
        .item(&item(app, "theme:system", "Match System", None)?)
        .build()?;
    let view = SubmenuBuilder::new(app, "View")
        .item(&item(
            app,
            "toggle-sidebar",
            "Toggle Sidebar",
            Some("CmdOrCtrl+B"),
        )?)
        .item(&item(
            app,
            "command-palette",
            "Command Palette…",
            Some("CmdOrCtrl+K"),
        )?)
        .separator()
        .item(&theme)
        .separator()
        .fullscreen()
        .build()?;

    let go = SubmenuBuilder::new(app, "Go")
        .item(&item(app, "nav:/", "Overview", Some("CmdOrCtrl+1"))?)
        .separator()
        .item(&item(app, "nav:/settings/", "Settings", None)?)
        .item(&item(app, "nav:/about/", "About ConvertX", None)?)
        .build()?;

    let window = SubmenuBuilder::new(app, "Window")
        .minimize()
        .maximize()
        .separator()
        .close_window()
        .build()?;

    let help = SubmenuBuilder::new(app, "Help")
        .item(&item(
            app,
            "nav:/about/#shortcuts",
            "Keyboard Shortcuts",
            None,
        )?)
        .item(&item(app, "nav:/about/", "Credits and Licenses", None)?)
        .item(&item(
            app,
            "nav:/settings/?tab=dependencies",
            "FFmpeg and Dependencies",
            None,
        )?)
        .build()?;

    MenuBuilder::new(app)
        .items(&[&app_menu, &file, &edit, &view, &go, &window, &help])
        .build()
}

/// Forwards ConvertX menu selections to the UI. Predefined items (copy,
/// quit, …) are handled natively and never reach here with our prefix.
pub fn handle<R: Runtime>(app: &AppHandle<R>, id: &str) {
    if let Some(action) = id.strip_prefix(PREFIX)
        && let Err(err) = app.emit(MENU_EVENT, action)
    {
        tracing::warn!(error = %err, "could not emit menu event");
    }
}

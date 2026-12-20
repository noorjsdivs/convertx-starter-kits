//! Opens the starter kit's outside links (the course, the full source code,
//! the author's pages) in the system browser. Only `https` links to an
//! allow-listed set of hosts are accepted, so the webview can't be used to
//! launch arbitrary URLs or local files.

use convertx_core::AppError;
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

/// Hosts the app links to. Subdomains of these are accepted too.
const ALLOWED_HOSTS: &[&str] = &[
    "buymeacoffee.com",
    "youtu.be",
    "youtube.com",
    "github.com",
    "reactbd.com",
    "medium.com",
];

/// Longest URL accepted (IPC input limit).
const MAX_URL_LEN: usize = 2048;

/// Returns the host of an `https` URL, lower-cased, or `None` if the URL is not
/// a plain `https://host/...` address (no credentials, no port).
fn https_host(url: &str) -> Option<String> {
    let rest = url.strip_prefix("https://")?;
    let end = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let host = &rest[..end];
    if host.is_empty() || host.contains(['@', ':']) {
        return None;
    }
    Some(host.to_ascii_lowercase())
}

/// True when `url` is an `https` link to an allow-listed host.
pub fn is_allowed_link(url: &str) -> bool {
    if url.len() > MAX_URL_LEN || url.chars().any(char::is_whitespace) {
        return false;
    }
    https_host(url).is_some_and(|host| {
        ALLOWED_HOSTS
            .iter()
            .any(|allowed| host == *allowed || host.ends_with(&format!(".{allowed}")))
    })
}

/// Opens an allow-listed `https` link in the default browser.
#[tauri::command]
pub fn open_link(app: AppHandle, url: String) -> Result<(), AppError> {
    if !is_allowed_link(&url) {
        return Err(AppError::invalid_input(
            "That link can't be opened from ConvertX.",
        ));
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| AppError::internal("Couldn't open your browser.").with_detail(e.to_string()))
}

#[cfg(test)]
mod tests {
    use super::is_allowed_link;

    #[test]
    fn accepts_the_kit_links() {
        assert!(is_allowed_link("https://youtu.be/mnqhBF9R2zw?t=10334"));
        assert!(is_allowed_link("https://buymeacoffee.com/reactbd/extras"));
        assert!(is_allowed_link("https://www.youtube.com/@reactjsbd"));
        assert!(is_allowed_link(
            "https://github.com/noorjsdivs/convertx-starter-kits"
        ));
    }

    #[test]
    fn rejects_everything_else() {
        assert!(!is_allowed_link("http://youtu.be/x"));
        assert!(!is_allowed_link("file:///etc/passwd"));
        assert!(!is_allowed_link("https://evil.example/youtu.be"));
        assert!(!is_allowed_link("https://youtu.be.evil.example/"));
        assert!(!is_allowed_link("https://user@github.com/"));
        assert!(!is_allowed_link("https://github.com:444/"));
        assert!(!is_allowed_link("https://notgithub.com/"));
        assert!(!is_allowed_link("https://github.com/a b"));
    }
}

import { call, isDesktop } from "./ipc";

/**
 * Opens an outside link: through the Rust `open_link` command in the desktop
 * app (which only allows the kit's own https hosts), or a new tab in a browser.
 */
export async function openLink(url: string): Promise<void> {
  if (isDesktop()) {
    await call("open_link", { url });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

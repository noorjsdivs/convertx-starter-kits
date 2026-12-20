import { open } from "@tauri-apps/plugin-dialog";

import { SUPPORTED_INPUT_EXTENSIONS } from "@/lib/formats";

import { call, isDesktop } from "./ipc";

export const inspectFiles = (paths: string[]) => call("inspect_files", { paths });

/** Opens the native file picker. Resolves to an empty list when cancelled. */
export async function pickFiles(): Promise<string[]> {
  if (!isDesktop()) return [];
  const selection = await open({
    multiple: true,
    directory: false,
    title: "Add files to ConvertX",
    filters: [
      { name: "Supported media", extensions: [...SUPPORTED_INPUT_EXTENSIONS] },
      { name: "All files", extensions: ["*"] },
    ],
  });
  return selection ?? [];
}

/** Opens the native folder picker. Folders are expanded by Rust with limits. */
export async function pickFolder(): Promise<string[]> {
  if (!isDesktop()) return [];
  const selection = await open({ multiple: false, directory: true, title: "Add a folder" });
  return selection ? [selection] : [];
}

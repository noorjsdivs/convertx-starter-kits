import { useSyncExternalStore } from "react";

import { isDesktop } from "@/services/ipc";

const noopSubscribe = () => () => {};

/**
 * Whether the app runs in the desktop shell. Uses `useSyncExternalStore` so the
 * statically exported HTML (rendered with `false`) hydrates without mismatch.
 */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(noopSubscribe, isDesktop, () => false);
}

export function isMacPlatform(): boolean {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
}

export function useIsMac(): boolean {
  return useSyncExternalStore(noopSubscribe, isMacPlatform, () => false);
}

/** Label for the platform's primary modifier key. */
export function useModKey(): string {
  return useIsMac() ? "⌘" : "Ctrl";
}

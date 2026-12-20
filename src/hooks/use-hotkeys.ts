import { useEffect, useRef } from "react";

import { isMacPlatform } from "./use-platform";

export interface Hotkey {
  /** Lowercase `KeyboardEvent.key`, e.g. "k", ",", "/". */
  key: string;
  /** Requires ⌘ on macOS or Ctrl elsewhere. */
  mod?: boolean;
  shift?: boolean;
  /** Fire even while focus is in a text field. */
  allowInInput?: boolean;
  handler: (event: KeyboardEvent) => void;
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** Registers global shortcuts with a single, correctly cleaned-up listener. */
export function useHotkeys(hotkeys: Hotkey[]): void {
  const ref = useRef(hotkeys);
  useEffect(() => {
    ref.current = hotkeys;
  });

  useEffect(() => {
    const mac = isMacPlatform();
    const onKeyDown = (event: KeyboardEvent) => {
      const modPressed = mac ? event.metaKey : event.ctrlKey;
      for (const hotkey of ref.current) {
        if (event.key.toLowerCase() !== hotkey.key) continue;
        if (Boolean(hotkey.mod) !== modPressed) continue;
        if (Boolean(hotkey.shift) !== event.shiftKey) continue;
        if (!hotkey.allowInInput && isEditable(event.target)) continue;
        event.preventDefault();
        hotkey.handler(event);
        return;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useEffect, useRef, useState } from "react";

import { isDesktop } from "@/services/ipc";

export interface DragState {
  dragging: boolean;
  /** Paths being dragged (known from the moment the drag enters the window). */
  paths: string[];
  /** Cursor position in CSS pixels, relative to the webview. */
  position: Point | null;
  /** Where the drag entered the window (anchors the drop ring). */
  origin: Point | null;
}

export interface Point {
  x: number;
  y: number;
}

const IDLE: DragState = { dragging: false, paths: [], position: null, origin: null };

/**
 * Subscribes to native drag-and-drop on the main webview. Native events are
 * required because HTML5 drop events do not expose real file-system paths.
 *
 * - Positions are converted to CSS pixels (see `scale` below).
 * - `over` fires on every mouse move, so state updates are coalesced to one
 *   per animation frame.
 * - The subscription is torn down safely even if the component unmounts
 *   before the async `listen` resolves (no stale listeners).
 */
export function useDesktopFileDrop(
  onDrop: (paths: string[], position: Point, origin: Point) => void,
): DragState {
  const [state, setState] = useState<DragState>(IDLE);
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  });

  useEffect(() => {
    if (!isDesktop()) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    let frame = 0;
    let pending: DragState = IDLE;

    const commit = (next: DragState, immediate = false) => {
      pending = next;
      if (immediate) {
        cancelAnimationFrame(frame);
        frame = 0;
        setState(next);
        return;
      }
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setState(pending);
      });
    };
    // Tauri labels the drag position "physical", but wry 0.58 passes the
    // platform's own units through: macOS NSView points and GTK widget
    // coordinates are already CSS pixels; only Windows (WebView2,
    // ScreenToClient) reports device pixels.
    const scale = /Windows/.test(navigator.userAgent) ? window.devicePixelRatio || 1 : 1;
    const toCss = (p: Point): Point => ({ x: p.x / scale, y: p.y / scale });

    getCurrentWebview()
      .onDragDropEvent(({ payload }) => {
        switch (payload.type) {
          case "enter": {
            const at = toCss(payload.position);
            commit({ dragging: true, paths: payload.paths, position: at, origin: at }, true);
            break;
          }
          case "over":
            commit({ ...pending, dragging: true, position: toCss(payload.position) });
            break;
          case "leave":
            commit(IDLE, true);
            break;
          case "drop": {
            const at = toCss(payload.position);
            const origin = pending.origin ?? at;
            commit(IDLE, true);
            if (payload.paths.length > 0) onDropRef.current(payload.paths, at, origin);
            break;
          }
        }
      })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch((error: unknown) => console.error("Failed to subscribe to file drops", error));

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      unlisten?.();
    };
  }, []);

  return state;
}

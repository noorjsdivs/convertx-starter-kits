import { flushSync } from "react-dom";

export type ThemeChoice = "dark" | "light" | "system";
type Resolved = "dark" | "light";

const REVEAL_MS = 720;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function systemTheme(): Resolved {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/** The theme currently painted on `<html>` (dark unless `light` is set). */
export function currentTheme(): Resolved {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

/**
 * Switches theme with a circular reveal that grows from the centre of the
 * window: the new theme expands over the old one.
 *
 * How it works (View Transition API, supported by WebKit on macOS,
 * WebView2 on Windows and recent WebKitGTK):
 * 1. `startViewTransition` snapshots the page as it looks now.
 * 2. Inside its callback the theme class is applied *synchronously*.
 *    next-themes would apply it in an effect, after the snapshot was taken,
 *    so we set the class ourselves and use `flushSync` to commit React's state
 *    in the same tick.
 * 3. Once both snapshots are ready, the new one is revealed through a growing
 *    `clip-path: circle()`.
 *
 * Without the API, or with reduced motion, the theme simply switches.
 */
export function changeTheme(choice: ThemeChoice, setTheme: (theme: string) => void): void {
  const next = choice === "system" ? systemTheme() : choice;
  const root = document.documentElement;

  const apply = () => {
    root.classList.remove("dark", "light");
    root.classList.add(next);
    root.style.colorScheme = next;
    flushSync(() => setTheme(choice));
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (
    next === currentTheme() ||
    reduceMotion ||
    typeof document.startViewTransition !== "function"
  ) {
    apply();
    return;
  }

  const x = window.innerWidth / 2;
  const y = window.innerHeight / 2;
  // Radius that reaches the farthest corner from the centre.
  const radius = Math.hypot(x, y);

  const transition = document.startViewTransition(apply);
  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        },
        { duration: REVEAL_MS, easing: EASE, pseudoElement: "::view-transition-new(root)" },
      );
    })
    // A transition can be skipped (e.g. another one started); the theme is
    // already applied by then, so there is nothing to recover.
    .catch(() => {});
}

/** Flips between dark and light, based on what is on screen right now. */
export function toggleTheme(setTheme: (theme: string) => void): void {
  changeTheme(currentTheme() === "dark" ? "light" : "dark", setTheme);
}

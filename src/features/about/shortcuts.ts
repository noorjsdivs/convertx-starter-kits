/** Single source for documented shortcuts. `mod` renders as ⌘ or Ctrl. */
export const SHORTCUTS = [
  { keys: ["mod", "K"], description: "Open the command palette" },
  { keys: ["mod", "O"], description: "Add files" },
  { keys: ["mod", "B"], description: "Toggle the sidebar" },
  { keys: ["mod", "Shift", "L"], description: "Toggle dark and light theme" },
  { keys: ["mod", ","], description: "Open settings" },
  { keys: ["mod", "1"], description: "Go to Overview" },
  { keys: ["mod", "Shift", "O"], description: "Add a folder (macOS menu)" },
  { keys: ["Esc"], description: "Close dialogs and menus" },
  { keys: ["Tab"], description: "Move focus; Shift+Tab moves back" },
] as const;

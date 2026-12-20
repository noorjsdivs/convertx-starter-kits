/**
 * Every outside link the starter kit shows, in one place. Change them here
 * (or through `NEXT_PUBLIC_*` variables in `.env`) and the whole app follows.
 */

/** The complete ConvertX source code (all 14 tools, every engine). */
export const FULL_SOURCE_URL =
  process.env.NEXT_PUBLIC_FULL_SOURCE_URL ?? "https://buymeacoffee.com/reactbd/extras";

/** The author's Buy Me a Coffee page: support and every other project. */
export const SUPPORT_URL = "https://buymeacoffee.com/reactbd";

/** The free YouTube course that builds ConvertX from an empty folder. */
export const COURSE_VIDEO_ID = "mnqhBF9R2zw";
export const COURSE_URL = `https://youtu.be/${COURSE_VIDEO_ID}`;

/** This starter kit's repository. */
export const STARTER_REPO_URL = "https://github.com/noorjsdivs/convertx-starter-kits";

export const AUTHOR_URL = "https://reactbd.com";
export const MEDIUM_URL = "https://medium.com/@reactbd";

/** A link to the course video at a chapter, in seconds from the start. */
export function courseAt(seconds: number): string {
  return `${COURSE_URL}?t=${Math.max(0, Math.floor(seconds))}`;
}

/** The course chapters, with their start times in the full video. */
export const COURSE_PARTS = [
  { part: 0, title: "Intro: ConvertX and all 14 tools, live", at: 0 },
  { part: 1, title: "Setup on macOS, Windows and Linux", at: 575 },
  { part: 2, title: "The architecture, and an empty project", at: 920 },
  { part: 3, title: "Rust essentials for this project", at: 1293 },
  { part: 4, title: "The core crate: errors and file formats", at: 2633 },
  { part: 5, title: "Inspection, safe outputs and cancellation", at: 3847 },
  { part: 6, title: "System checks, Tauri commands and typed IPC", at: 5454 },
  { part: 7, title: "The design system", at: 6823 },
  { part: 8, title: "The app shell", at: 7907 },
  { part: 9, title: "Image engine: options and safe decoding", at: 9103 },
  { part: 10, title: "Image engine: encoders, target size and resize", at: 10334 },
  { part: 11, title: "Image engine: editing and watermarks", at: 11544 },
  { part: 12, title: "The job engine", at: 12315 },
  { part: 13, title: "History, settings and presets with SQLite", at: 14016 },
  { part: 14, title: "The image tools and the drop ring", at: 15437 },
  { part: 15, title: "FFmpeg foundations", at: 16467 },
  { part: 16, title: "The video engine and tools", at: 18035 },
  { part: 17, title: "Audio and the media UI", at: 19100 },
  { part: 18, title: "The PDF engine and tools", at: 20224 },
  { part: 19, title: "Testing and the quality gate", at: 21479 },
  { part: 20, title: "Shipping on every OS", at: 22396 },
  { part: 21, title: "Recap and what to build next", at: 22952 },
] as const;

export type CoursePart = (typeof COURSE_PARTS)[number];

export function coursePart(part: number): CoursePart | undefined {
  return COURSE_PARTS.find((p) => p.part === part);
}

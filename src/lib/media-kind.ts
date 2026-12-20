import type { MediaKind } from "@/types";

/**
 * Media kind guessed from a file name's extension.
 *
 * Only for instant UI hints (the drag-and-drop ring, before any file has been
 * read). The real kind always comes from Rust, which detects it from the
 * file's content.
 */
const KIND_BY_EXTENSION: Record<string, MediaKind> = {
  jpg: "image",
  jpeg: "image",
  png: "image",
  webp: "image",
  avif: "image",
  gif: "image",
  bmp: "image",
  tif: "image",
  tiff: "image",
  ico: "image",
  heic: "image",
  heif: "image",
  mp4: "video",
  mov: "video",
  m4v: "video",
  webm: "video",
  mkv: "video",
  avi: "video",
  mpg: "video",
  mpeg: "video",
  mp3: "audio",
  wav: "audio",
  flac: "audio",
  aac: "audio",
  m4a: "audio",
  ogg: "audio",
  opus: "audio",
  aif: "audio",
  aiff: "audio",
  pdf: "document",
};

export function kindFromPath(path: string): MediaKind {
  const name = path.split(/[\\/]/).pop() ?? "";
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return "unknown";
  return KIND_BY_EXTENSION[name.slice(dot + 1).toLowerCase()] ?? "unknown";
}

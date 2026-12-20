import type { FileFormat, MediaKind } from "@/types";

/** Display labels. `Record<FileFormat, …>` makes a missing format a type error. */
export const FORMAT_LABELS: Record<FileFormat, string> = {
  jpeg: "JPEG",
  png: "PNG",
  webp: "WebP",
  avif: "AVIF",
  gif: "GIF",
  bmp: "BMP",
  tiff: "TIFF",
  ico: "ICO",
  heic: "HEIC",
  mp4: "MP4",
  mov: "MOV",
  m4v: "M4V",
  webm: "WebM",
  mkv: "MKV",
  avi: "AVI",
  mpeg: "MPEG",
  mp3: "MP3",
  wav: "WAV",
  flac: "FLAC",
  aac: "AAC",
  m4a: "M4A",
  ogg: "OGG",
  opus: "Opus",
  aiff: "AIFF",
  pdf: "PDF",
};

export const MEDIA_KIND_LABELS: Record<MediaKind, string> = {
  image: "Image",
  video: "Video",
  audio: "Audio",
  document: "Document",
  unknown: "Unsupported",
};

/**
 * Extensions offered in the native file picker. This is a convenience filter
 * only — Rust re-detects every file from its content.
 */
export const SUPPORTED_INPUT_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "avif",
  "gif",
  "bmp",
  "tif",
  "tiff",
  "ico",
  "heic",
  "heif",
  "mp4",
  "mov",
  "m4v",
  "webm",
  "mkv",
  "avi",
  "mpg",
  "mpeg",
  "mp3",
  "wav",
  "flac",
  "aac",
  "m4a",
  "ogg",
  "opus",
  "aif",
  "aiff",
  "pdf",
] as const;

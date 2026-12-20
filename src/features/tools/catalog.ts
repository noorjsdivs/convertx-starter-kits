import {
  AudioLines,
  Combine,
  FileImage,
  FileOutput,
  Gauge,
  ImageDown,
  Images,
  type LucideIcon,
  Music,
  PenLine,
  Scaling,
  Scissors,
  Sparkles,
  SquareSplitVertical,
  Video,
} from "lucide-react";

import type { MediaKind } from "@/types";

export type ToolGroup = "media" | "document";

/**
 * The tools of the full ConvertX app. In this starter kit they are a showcase:
 * each page explains the tool and links to the part of the course that builds
 * its engine, and to the complete source code.
 */
export type ToolStatus = "full-version";

export type ToolId =
  | "image-converter"
  | "image-compressor"
  | "image-resizer"
  | "image-editor"
  | "video-converter"
  | "video-compressor"
  | "audio-converter"
  | "audio-extractor"
  | "pdf-merge"
  | "pdf-split"
  | "pdf-extract"
  | "pdf-to-image"
  | "image-to-pdf"
  | "pdf-optimize";

export interface Tool {
  id: ToolId;
  name: string;
  /** Verb-first label used on quick-access cards ("Convert Images"). */
  actionLabel: string;
  description: string;
  group: ToolGroup;
  icon: LucideIcon;
  /** Media kinds the tool accepts as input; drives drop suggestions. */
  accepts: readonly MediaKind[];
  status: ToolStatus;
  /** Needs a working FFmpeg build. */
  requiresFfmpeg: boolean;
  capabilities: readonly string[];
  /** The course part that builds this tool's engine (see `COURSE_PARTS`). */
  builtIn: number;
}

export const TOOLS = [
  {
    id: "image-converter",
    name: "Image Converter",
    actionLabel: "Convert Images",
    description:
      "Convert between JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF and ICO (HEIC input via FFmpeg).",
    group: "media",
    icon: Images,
    accepts: ["image"],
    status: "full-version",
    builtIn: 10,
    requiresFfmpeg: false,
    capabilities: [
      "Single and batch conversion with format-specific quality controls",
      "Transparency preservation with a configurable background for opaque formats",
      "EXIF orientation correction and optional metadata removal",
      "Warnings before animation or extra frames would be discarded",
    ],
  },
  {
    id: "image-compressor",
    name: "Image Compressor",
    actionLabel: "Compress Images",
    description: "Shrink images with lossless or lossy compression and live size comparison.",
    group: "media",
    icon: ImageDown,
    accepts: ["image"],
    status: "full-version",
    builtIn: 10,
    requiresFfmpeg: false,
    capabilities: [
      "Maximum Quality, Balanced, Small File and Custom presets",
      "Best-effort target file size, clearly labelled as an estimate",
      "Before-and-after comparison with actual output sizes",
    ],
  },
  {
    id: "image-resizer",
    name: "Image Resizer",
    actionLabel: "Resize Images",
    description: "Resize by pixels or percentage with fit, fill, crop and stretch modes.",
    group: "media",
    icon: Scaling,
    accepts: ["image"],
    status: "full-version",
    builtIn: 10,
    requiresFfmpeg: false,
    capabilities: [
      "Presets for YouTube, Shorts, Instagram, Full HD and 4K",
      "Aspect-ratio locking and a prevent-enlargement option",
      "High-quality interpolation filters for batch resizing",
    ],
  },
  {
    id: "image-editor",
    name: "Image Editor",
    actionLabel: "Edit Images",
    description: "Non-destructive crop, rotate, adjust and watermark with undo and redo.",
    group: "media",
    icon: PenLine,
    accepts: ["image"],
    status: "full-version",
    builtIn: 11,
    requiresFfmpeg: false,
    capabilities: [
      "Crop, rotate, flip, brightness, contrast, saturation, blur and sharpen",
      "Reduced-resolution previews; full-resolution export",
      "Optional text or image watermark",
    ],
  },
  {
    id: "video-converter",
    name: "Video Converter",
    actionLabel: "Convert Videos",
    description: "Convert between MP4, MOV, WebM, MKV and more using your FFmpeg build.",
    group: "media",
    icon: Video,
    accepts: ["video"],
    status: "full-version",
    builtIn: 16,
    requiresFfmpeg: true,
    capabilities: [
      "Only codec/container combinations your FFmpeg build supports are offered",
      "Resolution, frame rate, bitrate, CRF and trimming controls",
      "Real progress parsed from FFmpeg with safe cancellation",
    ],
  },
  {
    id: "video-compressor",
    name: "Video Compressor",
    actionLabel: "Compress Videos",
    description: "Reduce video size with quality presets and resolution targets.",
    group: "media",
    icon: Gauge,
    accepts: ["video"],
    status: "full-version",
    builtIn: 16,
    requiresFfmpeg: true,
    capabilities: [
      "High Quality, Balanced, Small File and Maximum Compression presets",
      "Best-effort target size using bitrate estimation",
      "Output resolutions from 480p to 2160p",
    ],
  },
  {
    id: "audio-converter",
    name: "Audio Converter",
    actionLabel: "Convert Audio",
    description: "Convert between MP3, WAV, FLAC, AAC, M4A, OGG, Opus and AIFF.",
    group: "media",
    icon: Music,
    accepts: ["audio"],
    status: "full-version",
    builtIn: 17,
    requiresFfmpeg: true,
    capabilities: [
      "Bitrate, sample rate, channel layout and CBR/VBR controls",
      "Trimming, fades, volume and loudness normalization",
    ],
  },
  {
    id: "audio-extractor",
    name: "Audio Extractor",
    actionLabel: "Extract Audio",
    description: "Pull the audio track out of any supported video file.",
    group: "media",
    icon: AudioLines,
    accepts: ["video"],
    status: "full-version",
    builtIn: 17,
    requiresFfmpeg: true,
    capabilities: ["Lossless stream copy when the target format allows it", "Batch extraction"],
  },
  {
    id: "pdf-merge",
    name: "PDF Merge",
    actionLabel: "Merge PDF",
    description: "Combine several PDF documents in the order you choose.",
    group: "document",
    icon: Combine,
    accepts: ["document"],
    status: "full-version",
    builtIn: 18,
    requiresFfmpeg: false,
    capabilities: ["Reorder documents with the arrow buttons", "Page counts for every input"],
  },
  {
    id: "pdf-split",
    name: "PDF Split",
    actionLabel: "Split PDF",
    description: "Split a PDF into single pages, ranges or fixed intervals.",
    group: "document",
    icon: SquareSplitVertical,
    accepts: ["document"],
    status: "full-version",
    builtIn: 18,
    requiresFfmpeg: false,
    capabilities: ["Validated page ranges", "Split every page or every N pages"],
  },
  {
    id: "pdf-extract",
    name: "PDF Extract",
    actionLabel: "Extract Pages",
    description: "Extract selected pages into a new document.",
    group: "document",
    icon: Scissors,
    accepts: ["document"],
    status: "full-version",
    builtIn: 18,
    requiresFfmpeg: false,
    capabilities: ["Select individual pages or ranges"],
  },
  {
    id: "pdf-to-image",
    name: "PDF to Image",
    actionLabel: "PDF to Image",
    description: "Render PDF pages to PNG or JPEG at a chosen DPI.",
    group: "document",
    icon: FileImage,
    accepts: ["document"],
    status: "full-version",
    builtIn: 18,
    requiresFfmpeg: false,
    capabilities: [
      "Built-in Rust renderer (hayro), no external dependency",
      "PNG or JPEG at 36–600 DPI",
    ],
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    actionLabel: "Image to PDF",
    description: "Assemble images into a PDF with page size, margins and fit modes.",
    group: "document",
    icon: FileOutput,
    accepts: ["image"],
    status: "full-version",
    builtIn: 18,
    requiresFfmpeg: false,
    capabilities: ["A4, Letter and custom page sizes", "Fit, fill and original-size modes"],
  },
  {
    id: "pdf-optimize",
    name: "PDF Optimize",
    actionLabel: "Optimize PDF",
    description: "Remove unused objects and recompress images where it is safe.",
    group: "document",
    icon: Sparkles,
    accepts: ["document"],
    status: "full-version",
    builtIn: 18,
    requiresFfmpeg: false,
    capabilities: ["Reports actual size difference — reduction is never guaranteed"],
  },
] as const satisfies readonly Tool[];

/** Order of quick-access cards on the dashboard (prompt §6). */
export const QUICK_TOOL_IDS: readonly ToolId[] = [
  "image-converter",
  "image-compressor",
  "image-resizer",
  "video-converter",
  "video-compressor",
  "audio-converter",
  "audio-extractor",
  "pdf-merge",
  "pdf-split",
  "image-to-pdf",
];

const BY_ID = new Map<string, Tool>(TOOLS.map((tool): [string, Tool] => [tool.id, tool]));

export function getTool(id: string): Tool | undefined {
  return BY_ID.get(id);
}

export function toolsInGroup(group: ToolGroup): Tool[] {
  return TOOLS.filter((tool) => tool.group === group);
}

/** Tools that accept at least one of the given media kinds, catalog order. */
export function suggestTools(kinds: Iterable<MediaKind>): Tool[] {
  const wanted = new Set(kinds);
  return TOOLS.filter((tool) => tool.accepts.some((kind) => wanted.has(kind)));
}

export function searchTools(query: string): Tool[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...TOOLS];
  return TOOLS.filter((tool) =>
    [tool.name, tool.actionLabel, tool.description].some((text) => text.toLowerCase().includes(q)),
  );
}

export function toolHref(id: string): string {
  return `/tools/${id}/`;
}

/**
 * The media kind whose palette colour a tool wears (icon tiles). Usually what
 * it accepts; tools that turn one kind into another wear the result's colour.
 */
export function toolAccent(tool: Pick<Tool, "id" | "accepts">): MediaKind {
  if (tool.id === "audio-extractor") return "audio";
  if (tool.id === "image-to-pdf") return "document";
  return tool.accepts[0] ?? "document";
}

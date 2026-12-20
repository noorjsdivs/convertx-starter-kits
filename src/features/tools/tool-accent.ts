import type { MediaKind } from "@/types";

/** Icon-tile colours per media kind (semantic `kind-*` tokens). */
export const ACCENT_TILE: Record<MediaKind, string> = {
  image: "bg-kind-image/12 text-kind-image",
  video: "bg-kind-video/12 text-kind-video",
  audio: "bg-kind-audio/14 text-kind-audio",
  document: "bg-kind-document/12 text-kind-document",
  unknown: "bg-muted text-muted-foreground",
};

import { File, FileAudio, FileImage, FileText, FileVideo, FileWarning } from "lucide-react";

import { cn } from "@/lib/utils";
import type { MediaKind } from "@/types";

const ICONS = {
  image: FileImage,
  video: FileVideo,
  audio: FileAudio,
  document: FileText,
  unknown: File,
} as const;

/** Tinted tile + icon colour for each media kind. */
export const KIND_TONES: Record<MediaKind, string> = {
  image: "bg-kind-image/12 text-kind-image",
  video: "bg-kind-video/14 text-kind-video",
  audio: "bg-kind-audio/14 text-kind-audio",
  document: "bg-kind-document/12 text-kind-document",
  unknown: "bg-muted text-subtle-foreground",
};

export function FileTypeIcon({
  kind,
  error = false,
  className,
}: {
  kind: MediaKind;
  error?: boolean;
  className?: string;
}) {
  const Icon = error ? FileWarning : ICONS[kind];
  return (
    <div
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-md",
        error ? "bg-destructive-soft text-destructive" : KIND_TONES[kind],
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
    </div>
  );
}

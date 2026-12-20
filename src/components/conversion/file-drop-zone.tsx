"use client";

import { FilePlus2, FolderPlus, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useAddFiles } from "@/features/files/use-add-files";
import { useIsDesktop, useModKey } from "@/hooks/use-platform";
import { FORMAT_LABELS } from "@/lib/formats";

const FORMAT_LINE = Object.values(FORMAT_LABELS).join(" · ");

/** Empty-state drop target. Actual drops are handled window-wide by the shell. */
export function FileDropZone() {
  const desktop = useIsDesktop();
  const { addFromPicker, addFolderFromPicker } = useAddFiles();
  const mod = useModKey();

  return (
    <section
      aria-label="Add files"
      className="relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border border-dashed border-border-strong bg-surface px-6 py-10 text-center"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,var(--brand-soft),transparent_60%)]"
      />
      <div className="relative flex size-10 items-center justify-center rounded-lg border border-border bg-elevated text-brand-foreground">
        <Upload className="size-[18px]" aria-hidden />
      </div>
      <div className="relative">
        <p className="text-sm font-medium">Drop files or folders anywhere</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {desktop
            ? "Files are inspected locally — ConvertX reads only their headers and never uploads anything."
            : "Adding files requires the ConvertX desktop app. This browser preview shows the interface only."}
        </p>
      </div>
      <div className="relative flex items-center gap-2">
        <Button onClick={() => void addFromPicker()} disabled={!desktop}>
          <FilePlus2 />
          Add files
          <Kbd className="ml-1 bg-white/15 text-primary-foreground">{mod} O</Kbd>
        </Button>
        <Button variant="outline" onClick={() => void addFolderFromPicker()} disabled={!desktop}>
          <FolderPlus />
          Add folder
        </Button>
      </div>
      <p className="relative max-w-xl font-mono text-2xs leading-relaxed text-subtle-foreground">
        {FORMAT_LINE}
      </p>
    </section>
  );
}

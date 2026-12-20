"use client";

import { AlertTriangle, Copy, FilePlus2, Trash2, X } from "lucide-react";
import { memo } from "react";
import { toast } from "sonner";

import { FileTypeIcon } from "@/components/common/file-type-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAddFiles } from "@/features/files/use-add-files";
import { FORMAT_LABELS } from "@/lib/formats";
import { formatBytes, formatRelativeTime } from "@/lib/units";
import { cn } from "@/lib/utils";
import { entryName, type FileEntry, useFileStore } from "@/stores/file-store";

export function FileList() {
  const entries = useFileStore((s) => s.entries);
  const selected = useFileStore((s) => s.selected);
  const inspecting = useFileStore((s) => s.inspecting);
  const setAllSelected = useFileStore((s) => s.setAllSelected);
  const removeSelected = useFileStore((s) => s.removeSelected);
  const clear = useFileStore((s) => s.clear);
  const { addFromPicker } = useAddFiles();

  const totalBytes = entries.reduce(
    (sum, e) => sum + (e.status === "ok" ? e.file.sizeBytes : 0),
    0,
  );
  const allSelected = entries.length > 0 && selected.size === entries.length;
  const someSelected = selected.size > 0 && !allSelected;

  return (
    <section
      aria-label="Added files"
      className="overflow-hidden rounded-xl border border-border bg-surface shadow-card"
    >
      <div className="flex h-10 items-center gap-3 border-b border-border px-3">
        <Checkbox
          aria-label={allSelected ? "Deselect all files" : "Select all files"}
          checked={allSelected ? true : someSelected ? "indeterminate" : false}
          onCheckedChange={(value) => setAllSelected(value === true)}
        />
        <p className="text-xs text-muted-foreground" aria-live="polite">
          <span className="font-medium text-foreground">{entries.length}</span>{" "}
          {entries.length === 1 ? "file" : "files"}
          <span className="px-1.5 text-subtle-foreground">·</span>
          <span className="font-mono">{formatBytes(totalBytes)}</span>
          {selected.size > 0 && (
            <>
              <span className="px-1.5 text-subtle-foreground">·</span>
              {selected.size} selected
            </>
          )}
          {inspecting && <span className="ml-2 text-brand-foreground">Inspecting…</span>}
        </p>
        <div className="ml-auto flex items-center gap-1">
          {selected.size > 0 && (
            <Button variant="ghost" size="sm" onClick={removeSelected}>
              <Trash2 />
              Remove selected
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear
          </Button>
          <Button variant="outline" size="sm" onClick={() => void addFromPicker()}>
            <FilePlus2 />
            Add more
          </Button>
        </div>
      </div>
      <ul className="max-h-[360px] divide-y divide-border overflow-y-auto">
        {entries.map((entry) => (
          <FileRow key={entry.id} entry={entry} selected={selected.has(entry.id)} />
        ))}
      </ul>
    </section>
  );
}

const FileRow = memo(function FileRow({
  entry,
  selected,
}: {
  entry: FileEntry;
  selected: boolean;
}) {
  const toggleSelected = useFileStore((s) => s.toggleSelected);
  const remove = useFileStore((s) => s.remove);
  const name = entryName(entry);
  const path = entry.status === "ok" ? entry.file.path : entry.path;

  const copyPath = async () => {
    try {
      await navigator.clipboard.writeText(path);
      toast.success("Path copied");
    } catch {
      toast.error("Could not copy the path");
    }
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        {/* content-visibility lets the browser skip off-screen rows in large batches. */}
        <li
          className={cn(
            "group flex items-center gap-3 px-3 py-2 [contain-intrinsic-size:auto_48px] [content-visibility:auto]",
            selected && "bg-brand-soft/60",
          )}
        >
          <Checkbox
            aria-label={`Select ${name}`}
            checked={selected}
            onCheckedChange={() => toggleSelected(entry.id)}
          />
          <FileTypeIcon
            kind={entry.status === "ok" ? entry.file.mediaKind : "unknown"}
            error={entry.status === "error"}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium" title={name}>
              {name}
            </p>
            {entry.status === "ok" ? (
              <FileMeta entry={entry} />
            ) : (
              <p className="truncate text-xs text-destructive">{entry.error.message}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon-xs"
            className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            aria-label={`Remove ${name}`}
            onClick={() => remove([entry.id])}
          >
            <X />
          </Button>
        </li>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-44">
        <ContextMenuItem onSelect={() => toggleSelected(entry.id)}>
          {selected ? "Deselect" : "Select"}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => void copyPath()}>
          <Copy />
          Copy path
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onSelect={() => remove([entry.id])}>
          <Trash2 />
          Remove from list
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
});

function FileMeta({ entry }: { entry: Extract<FileEntry, { status: "ok" }> }) {
  const { file } = entry;
  return (
    <div className="flex min-w-0 items-center gap-2 font-mono text-2xs text-subtle-foreground">
      <span className="shrink-0">
        {file.format ? FORMAT_LABELS[file.format] : "Unknown format"}
      </span>
      <span aria-hidden>·</span>
      <span className="shrink-0">{formatBytes(file.sizeBytes)}</span>
      {file.modifiedAtMs !== null && (
        <>
          <span aria-hidden>·</span>
          <span className="truncate">modified {formatRelativeTime(file.modifiedAtMs)}</span>
        </>
      )}
      {file.extensionMismatch && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="warning" className="font-sans" tabIndex={0}>
              <AlertTriangle />
              Extension mismatch
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">
            The file is named “.{file.extension}” but its content is{" "}
            {file.format ? FORMAT_LABELS[file.format] : "a different format"}. ConvertX uses the
            actual content.
          </TooltipContent>
        </Tooltip>
      )}
      {file.detection === "extension" && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="muted" className="font-sans" tabIndex={0}>
              Unverified
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">
            The content signature was not recognized, so the format is inferred from the extension
            only. Processing will validate the file.
          </TooltipContent>
        </Tooltip>
      )}
      {file.mediaKind === "unknown" && (
        <Badge variant="destructive" className="font-sans">
          Unsupported
        </Badge>
      )}
    </div>
  );
}

import { create } from "zustand";

import { inspectFiles } from "@/services/files";
import { toAppError } from "@/services/ipc";
import type { AppError, FileInspection } from "@/types";

export type FileEntry =
  | { id: string; status: "ok"; file: FileInspection }
  | { id: string; status: "error"; path: string; error: AppError };

export interface AddResult {
  added: number;
  duplicates: number;
  failed: number;
  truncated: boolean;
}

interface FileState {
  entries: FileEntry[];
  selected: ReadonlySet<string>;
  inspecting: boolean;
  addPaths: (paths: string[]) => Promise<AddResult>;
  remove: (ids: Iterable<string>) => void;
  removeSelected: () => void;
  clear: () => void;
  /** Moves an entry to a new index (for tools that process files in order). */
  move: (id: string, toIndex: number) => void;
  toggleSelected: (id: string) => void;
  setAllSelected: (selected: boolean) => void;
}

const EMPTY: ReadonlySet<string> = new Set();

/**
 * Files staged in the workspace. Entries are keyed by absolute path, so the
 * same file can never be added twice. Inspection happens in Rust; this store
 * only holds the results.
 */
export const useFileStore = create<FileState>()((set, get) => ({
  entries: [],
  selected: EMPTY,
  inspecting: false,

  addPaths: async (paths) => {
    if (paths.length === 0) return { added: 0, duplicates: 0, failed: 0, truncated: false };
    set({ inspecting: true });
    try {
      const report = await inspectFiles(paths);
      const known = new Set(get().entries.map((e) => e.id));
      const fresh: FileEntry[] = [];
      let duplicates = 0;
      let failed = 0;
      for (const item of report.items) {
        const id = item.status === "ok" ? item.file.path : item.path;
        if (known.has(id)) {
          duplicates += 1;
          continue;
        }
        known.add(id);
        if (item.status === "ok") {
          fresh.push({ id, status: "ok", file: item.file });
        } else {
          failed += 1;
          fresh.push({ id, status: "error", path: item.path, error: item.error });
        }
      }
      set((s) => ({ entries: [...s.entries, ...fresh] }));
      return { added: fresh.length - failed, duplicates, failed, truncated: report.truncated };
    } catch (error) {
      throw toAppError(error);
    } finally {
      set({ inspecting: false });
    }
  },

  remove: (ids) => {
    const drop = new Set(ids);
    set((s) => ({
      entries: s.entries.filter((e) => !drop.has(e.id)),
      selected: new Set([...s.selected].filter((id) => !drop.has(id))),
    }));
  },

  removeSelected: () => get().remove(get().selected),

  clear: () => set({ entries: [], selected: EMPTY }),

  move: (id, toIndex) =>
    set((s) => {
      const from = s.entries.findIndex((e) => e.id === id);
      if (from < 0) return {};
      const entries = [...s.entries];
      const [item] = entries.splice(from, 1);
      if (!item) return {};
      entries.splice(Math.max(0, Math.min(toIndex, entries.length)), 0, item);
      return { entries };
    }),

  toggleSelected: (id) =>
    set((s) => {
      const next = new Set(s.selected);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selected: next };
    }),

  setAllSelected: (selected) =>
    set((s) => ({ selected: selected ? new Set(s.entries.map((e) => e.id)) : EMPTY })),
}));

export function entryName(entry: FileEntry): string {
  if (entry.status === "ok") return entry.file.fileName;
  const parts = entry.path.split(/[\\/]/);
  return parts[parts.length - 1] || entry.path;
}

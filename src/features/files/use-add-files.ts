import { useCallback } from "react";
import { toast } from "sonner";

import { pickFiles, pickFolder } from "@/services/files";
import { toAppError } from "@/services/ipc";
import { type AddResult, useFileStore } from "@/stores/file-store";

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function describeAddResult(result: AddResult): { title: string; description?: string } {
  const notes: string[] = [];
  if (result.duplicates > 0) notes.push(`${plural(result.duplicates, "file")} already in the list`);
  if (result.failed > 0) notes.push(`${plural(result.failed, "item")} could not be read`);
  if (result.truncated) notes.push("folder scan stopped at the 2,000-file limit");
  const title =
    result.added > 0 ? `Added ${plural(result.added, "file")}` : "No new files were added";
  return notes.length > 0 ? { title, description: `${notes.join(" · ")}.` } : { title };
}

/** Shared "add files" actions with consistent feedback, used by every entry point. */
export function useAddFiles() {
  const addPaths = useFileStore((s) => s.addPaths);

  const add = useCallback(
    async (paths: string[]) => {
      if (paths.length === 0) return;
      try {
        const result = await addPaths(paths);
        const { title, description } = describeAddResult(result);
        const notify = result.failed > 0 || result.truncated ? toast.warning : toast.success;
        notify(title, description ? { description } : undefined);
      } catch (error) {
        const appError = toAppError(error);
        toast.error("Could not add files", { description: appError.message });
      }
    },
    [addPaths],
  );

  const addFromPicker = useCallback(async () => {
    try {
      await add(await pickFiles());
    } catch (error) {
      toast.error("The file picker could not be opened", {
        description: toAppError(error).message,
      });
    }
  }, [add]);

  const addFolderFromPicker = useCallback(async () => {
    try {
      await add(await pickFolder());
    } catch (error) {
      toast.error("The folder picker could not be opened", {
        description: toAppError(error).message,
      });
    }
  }, [add]);

  return { add, addFromPicker, addFolderFromPicker };
}

"use client";

import { FilePlus2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import type { DragState } from "@/hooks/use-desktop-file-drop";

const SPRING = { type: "spring", stiffness: 420, damping: 32, mass: 0.7 } as const;

/**
 * Full-window drop target shown while files are dragged over the app. Once
 * tools exist (Part 14), this becomes a ring of the tools that fit the files.
 */
export function DropOverlay({ drag }: { drag: DragState }) {
  const reduceMotion = useReducedMotion();
  const count = drag.paths.length;
  return (
    <AnimatePresence>
      {drag.dragging && (
        <motion.div
          key="drop-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.14 } }}
          transition={{ duration: 0.16 }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/72 p-8 backdrop-blur-[3px]"
          aria-live="polite"
        >
          {drag.position && (
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(520px circle at ${drag.position.x}px ${drag.position.y}px, color-mix(in oklab, var(--brand) 14%, transparent), transparent 65%)`,
              }}
            />
          )}
          <motion.div
            initial={reduceMotion ? false : { scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { scale: 0.95, opacity: 0 }}
            transition={SPRING}
            className="relative flex w-full max-w-md flex-col items-center gap-3 rounded-2xl border border-border/70 glass px-8 py-10 text-center shadow-overlay"
          >
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-gloss">
              <FilePlus2 className="size-5" aria-hidden />
            </div>
            <p className="text-base font-semibold">
              Drop to add {count === 1 ? "1 file" : count > 1 ? `${count} items` : "files"}
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              Folders are scanned up to 8 levels deep. Rust reads every file’s real type from its
              content.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

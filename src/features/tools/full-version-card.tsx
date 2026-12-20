import { Coffee, PlayCircle } from "lucide-react";

import { ExternalLink } from "@/components/common/external-link";
import { Button } from "@/components/ui/button";
import { COURSE_URL, FULL_SOURCE_URL } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * The "get the full version" card: where the starter kit ends and the complete
 * ConvertX source begins. Shown on the overview and on every tool page.
 */
export function FullVersionCard({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-xl border border-brand/40 bg-brand-soft p-5",
        compact && "p-4",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
          <Coffee className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold tracking-tight">
            Get the full ConvertX source code
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            This starter kit is the app shell. The full version adds every engine: images, video,
            audio and PDF, the parallel job queue, SQLite history and presets, tests and installers
            for macOS, Windows and Linux.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild size={compact ? "default" : "lg"}>
            <ExternalLink href={FULL_SOURCE_URL}>
              <Coffee />
              Get the full source code
            </ExternalLink>
          </Button>
          <Button asChild variant="outline" size={compact ? "default" : "lg"}>
            <ExternalLink href={COURSE_URL}>
              <PlayCircle />
              Watch the free course
            </ExternalLink>
          </Button>
        </div>
      </div>
    </section>
  );
}

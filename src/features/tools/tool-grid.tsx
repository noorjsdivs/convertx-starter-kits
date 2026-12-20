import Link from "next/link";

import { cn } from "@/lib/utils";

import { type Tool, toolAccent, toolHref } from "./catalog";
import { ACCENT_TILE } from "./tool-accent";

/** Cards linking to each tool's showcase page. */
export function ToolGrid({ tools, className }: { tools: readonly Tool[]; className?: string }) {
  return (
    <div className={cn("grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5", className)}>
      {tools.map((tool) => {
        const Icon = tool.icon;
        return (
          <Link
            key={tool.id}
            href={toolHref(tool.id)}
            className="group flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 shadow-raised transition-colors hover:border-border-strong hover:bg-elevated focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
                ACCENT_TILE[toolAccent(tool)],
              )}
            >
              <Icon />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium">{tool.actionLabel}</span>
              <span className="block text-xs text-muted-foreground">Full version</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

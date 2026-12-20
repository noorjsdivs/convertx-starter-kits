"use client";

import { Cpu, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsDesktop } from "@/hooks/use-platform";
import { useAppInfo, useDependencies, useSystemInfo } from "@/hooks/use-system-queries";
import { formatMemory } from "@/lib/units";
import { cn } from "@/lib/utils";

function StatusDot({ tone }: { tone: "ok" | "warn" | "idle" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 rounded-full",
        tone === "ok" && "bg-success",
        tone === "warn" && "bg-warning",
        tone === "idle" && "bg-subtle-foreground",
      )}
    />
  );
}

/** Bottom status bar: privacy, engine availability and host resources. */
export function StatusBar() {
  const desktop = useIsDesktop();
  const appInfo = useAppInfo();
  const system = useSystemInfo();
  const deps = useDependencies();

  const ffmpeg = deps.data?.find((d) => d.kind === "ffmpeg");
  const engineTone = deps.isPending ? "idle" : ffmpeg?.available ? "ok" : "warn";
  const engineLabel = !desktop
    ? "Browser preview"
    : deps.isPending
      ? "Checking FFmpeg…"
      : ffmpeg?.available
        ? `FFmpeg ${ffmpeg.version ?? ""}`.trim()
        : "FFmpeg not found";

  return (
    <footer
      role="status"
      aria-label="Application status"
      className="flex h-7 shrink-0 items-center gap-4 border-t border-sidebar-border bg-sidebar px-3 font-mono text-2xs text-subtle-foreground"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3 text-success" aria-hidden />
            Local processing
          </span>
        </TooltipTrigger>
        <TooltipContent>
          Files never leave this device. ConvertX makes no network requests.
        </TooltipContent>
      </Tooltip>

      <Link
        href="/settings/?tab=dependencies"
        className="flex items-center gap-1.5 rounded-sm hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <StatusDot tone={desktop ? engineTone : "idle"} />
        {engineLabel}
      </Link>

      <span className="ml-auto flex items-center gap-3">
        {system.data && (
          <span className="flex items-center gap-1.5">
            <Cpu className="size-3" aria-hidden />
            {system.data.logicalCores} cores · {formatMemory(system.data.totalMemoryBytes)}
          </span>
        )}
        {appInfo.data && <span>v{appInfo.data.version}</span>}
      </span>
    </footer>
  );
}

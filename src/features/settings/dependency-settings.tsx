"use client";

import { CheckCircle2, CircleAlert, MonitorOff, RefreshCw } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { SectionHeading } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsDesktop } from "@/hooks/use-platform";
import { useDependencies } from "@/hooks/use-system-queries";
import { toAppError } from "@/services/ipc";
import type { DependencySource, DependencyStatus } from "@/types";

const NAMES = { ffmpeg: "FFmpeg", ffprobe: "FFprobe" } as const;
const SOURCES: Record<DependencySource, string> = {
  bundled: "Bundled with ConvertX",
  systemPath: "System PATH",
  knownLocation: "Standard install location",
};

const INSTALL_STEPS = [
  { platform: "macOS", command: "brew install ffmpeg" },
  { platform: "Windows", command: "winget install --id Gyan.FFmpeg" },
  { platform: "Debian / Ubuntu", command: "sudo apt install ffmpeg" },
  { platform: "Fedora", command: "sudo dnf install ffmpeg" },
];

export function DependencySettings() {
  const desktop = useIsDesktop();
  const deps = useDependencies();

  if (!desktop) {
    return (
      <EmptyState
        icon={MonitorOff}
        title="Desktop app required"
        description="Dependency checks run native binaries, which is only possible inside the ConvertX desktop app."
      />
    );
  }

  const anyMissing = deps.data?.some((d) => !d.available) ?? false;

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="engines-heading">
        <SectionHeading
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => void deps.refetch()}
              disabled={deps.isFetching}
            >
              <RefreshCw className={deps.isFetching ? "animate-spin" : undefined} />
              Re-check
            </Button>
          }
        >
          <span id="engines-heading">Processing engines</span>
        </SectionHeading>
        {deps.isError ? (
          <ErrorState
            title="Dependency check failed"
            error={toAppError(deps.error)}
            onRetry={() => void deps.refetch()}
          />
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border bg-surface shadow-card">
            {deps.data
              ? deps.data.map((dep) => <DependencyRow key={dep.kind} dep={dep} />)
              : [0, 1].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-3.5">
                    <Skeleton className="size-4 rounded-full" />
                    <Skeleton className="h-3.5 w-40" />
                  </div>
                ))}
          </div>
        )}
      </section>

      <section aria-labelledby="troubleshooting-heading">
        <SectionHeading>
          <span id="troubleshooting-heading">Installing FFmpeg</span>
        </SectionHeading>
        <div className="rounded-lg border border-border bg-surface p-3.5 text-xs text-muted-foreground shadow-card">
          <p>
            ConvertX checks for FFmpeg now; later the video, audio and some image tools use it.{" "}
            {anyMissing
              ? "Install it with your platform’s package manager, then choose Re-check."
              : "Your installation was found and verified by running it."}{" "}
            ConvertX looks for a bundled copy, then your PATH, then common install folders.
          </p>
          <ul className="mt-3 grid gap-1.5">
            {INSTALL_STEPS.map(({ platform, command }) => (
              <li key={platform} className="grid grid-cols-[120px_1fr] items-center gap-3">
                <span>{platform}</span>
                <code className="w-fit rounded bg-muted px-1.5 py-0.5 font-mono text-2xs text-foreground">
                  {command}
                </code>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function DependencyRow({ dep }: { dep: DependencyStatus }) {
  return (
    <div className="flex items-start gap-3 p-3.5">
      {dep.available ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
      ) : (
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[13px] font-medium">{NAMES[dep.kind]}</p>
          {dep.version && (
            <span className="font-mono text-xs text-muted-foreground">{dep.version}</span>
          )}
          {dep.gplEnabled && <Badge variant="outline">GPL build</Badge>}
          {dep.nonfreeEnabled && <Badge variant="warning">Non-free build</Badge>}
        </div>
        {dep.available ? (
          <p className="mt-0.5 text-xs text-muted-foreground">
            {dep.source ? SOURCES[dep.source] : "Found"}
            {dep.path && (
              <>
                {" · "}
                <span data-selectable className="font-mono text-2xs break-all">
                  {dep.path}
                </span>
              </>
            )}
          </p>
        ) : (
          <p className="mt-0.5 text-xs text-muted-foreground">{dep.problem}</p>
        )}
      </div>
      <Badge variant={dep.available ? "success" : "warning"}>
        {dep.available ? "Available" : "Not found"}
      </Badge>
    </div>
  );
}

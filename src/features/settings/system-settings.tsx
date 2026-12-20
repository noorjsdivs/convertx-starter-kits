"use client";

import { MonitorOff } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { KeyValueList } from "@/components/common/key-value-list";
import { SectionHeading } from "@/components/common/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsDesktop } from "@/hooks/use-platform";
import { useSystemInfo } from "@/hooks/use-system-queries";
import { formatMemory } from "@/lib/units";
import { toAppError } from "@/services/ipc";

export function SystemSettings() {
  const desktop = useIsDesktop();
  const system = useSystemInfo();

  if (!desktop) {
    return (
      <EmptyState
        icon={MonitorOff}
        title="Desktop app required"
        description="System information is read natively by the ConvertX desktop app."
      />
    );
  }

  return (
    <section aria-labelledby="system-heading">
      <SectionHeading>
        <span id="system-heading">This computer</span>
      </SectionHeading>
      {system.isError ? (
        <ErrorState error={toAppError(system.error)} onRetry={() => void system.refetch()} />
      ) : system.data ? (
        <KeyValueList
          items={[
            {
              label: "Operating system",
              value: `${system.data.osName} ${system.data.osVersion}`.trim(),
            },
            { label: "Architecture", value: system.data.arch },
            { label: "Processor", value: system.data.cpuBrand || "Unknown" },
            {
              label: "CPU cores",
              value: `${system.data.logicalCores} logical${
                system.data.physicalCores ? ` · ${system.data.physicalCores} physical` : ""
              }`,
            },
            {
              label: "Memory",
              value: `${formatMemory(system.data.totalMemoryBytes)} total · ${formatMemory(
                system.data.availableMemoryBytes,
              )} available`,
            },
          ]}
        />
      ) : (
        <Skeleton className="h-48 w-full" />
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Read on this device. ConvertX does not read your host name or user name, and this
        information never leaves the device.
      </p>
    </section>
  );
}

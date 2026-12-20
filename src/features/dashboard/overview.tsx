"use client";

import { FilePlus2 } from "lucide-react";

import { PageContainer, PageHeader, SectionHeading } from "@/components/common/page-header";
import { FileDropZone } from "@/components/conversion/file-drop-zone";
import { FileList } from "@/components/conversion/file-list";
import { Button } from "@/components/ui/button";
import { useAddFiles } from "@/features/files/use-add-files";
import { getTool, QUICK_TOOL_IDS, type Tool } from "@/features/tools/catalog";
import { FullVersionCard } from "@/features/tools/full-version-card";
import { ToolGrid } from "@/features/tools/tool-grid";
import { useIsDesktop } from "@/hooks/use-platform";
import { useFileStore } from "@/stores/file-store";

const QUICK_TOOLS: Tool[] = QUICK_TOOL_IDS.flatMap((id) => getTool(id) ?? []);

export function Overview() {
  const hasFiles = useFileStore((s) => s.entries.length > 0);
  const desktop = useIsDesktop();
  const { addFromPicker } = useAddFiles();

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        title="Overview"
        description="Convert, compress and optimize media on this device. Nothing is uploaded."
        actions={
          <Button onClick={() => void addFromPicker()} disabled={!desktop}>
            <FilePlus2 />
            Add files
          </Button>
        }
      />

      <div className="flex flex-col gap-3">{hasFiles ? <FileList /> : <FileDropZone />}</div>

      <section>
        <SectionHeading>Quick tools</SectionHeading>
        <ToolGrid tools={QUICK_TOOLS} />
      </section>

      <FullVersionCard />
    </PageContainer>
  );
}

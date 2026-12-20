import { PageContainer, PageHeader, SectionHeading } from "@/components/common/page-header";

import { toolsInGroup } from "./catalog";
import { FullVersionCard } from "./full-version-card";
import { ToolGrid } from "./tool-grid";

export function AllTools() {
  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        title="All tools"
        description="The 14 tools of the full ConvertX app. Open one to see what it does and where the course builds it."
      />
      <FullVersionCard compact />
      <section>
        <SectionHeading>Media tools</SectionHeading>
        <ToolGrid tools={toolsInGroup("media")} className="xl:grid-cols-4" />
      </section>
      <section>
        <SectionHeading>Document tools</SectionHeading>
        <ToolGrid tools={toolsInGroup("document")} className="xl:grid-cols-3" />
      </section>
    </PageContainer>
  );
}

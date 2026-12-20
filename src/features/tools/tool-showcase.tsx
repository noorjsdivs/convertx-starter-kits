import { Check, PlayCircle } from "lucide-react";

import { ExternalLink } from "@/components/common/external-link";
import { PageContainer, PageHeader, SectionHeading } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { courseAt, coursePart } from "@/lib/links";
import { cn } from "@/lib/utils";

import { type Tool, toolAccent } from "./catalog";
import { FullVersionCard } from "./full-version-card";
import { ACCENT_TILE } from "./tool-accent";

/**
 * A tool's page in the starter kit: what the tool does, where the course
 * builds its engine, and the link to the full source code.
 */
export function ToolShowcase({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  const part = coursePart(tool.builtIn);

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        title={tool.name}
        description={tool.description}
        icon={<Icon />}
        iconClassName={ACCENT_TILE[toolAccent(tool)]}
        badge={<Badge variant="brand">Full version</Badge>}
      />

      <FullVersionCard />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-border bg-surface p-5 shadow-raised">
          <SectionHeading>What it does</SectionHeading>
          <ul className="flex flex-col gap-2">
            {tool.capabilities.map((capability) => (
              <li key={capability} className="flex gap-2 text-[13px]">
                <Check className="mt-0.5 size-4 shrink-0 text-success" />
                <span>{capability}</span>
              </li>
            ))}
            {tool.requiresFfmpeg && (
              <li className="flex gap-2 text-[13px] text-muted-foreground">
                <Check className="mt-0.5 size-4 shrink-0 text-success" />
                <span>Uses your FFmpeg build (Settings → Dependencies shows if one is found)</span>
              </li>
            )}
          </ul>
        </section>

        {part && (
          <section className="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-raised">
            <SectionHeading>Build it yourself</SectionHeading>
            <p className="text-[13px] text-muted-foreground">
              The free course builds this tool&apos;s Rust engine and screen step by step, starting
              from this exact shell.
            </p>
            <div className={cn("mt-4 rounded-lg border border-border bg-elevated px-4 py-3")}>
              <p className="text-xs font-medium text-muted-foreground">Part {part.part}</p>
              <p className="text-[14px] font-semibold">{part.title}</p>
            </div>
            <div className="mt-auto pt-4">
              <Button asChild variant="outline">
                <ExternalLink href={courseAt(part.at)}>
                  <PlayCircle />
                  Watch Part {part.part} on YouTube
                </ExternalLink>
              </Button>
            </div>
          </section>
        )}
      </div>
    </PageContainer>
  );
}

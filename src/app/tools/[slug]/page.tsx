import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getTool, TOOLS } from "@/features/tools/catalog";
import { ToolShowcase } from "@/features/tools/tool-showcase";

// Static export: every tool page is generated at build time.
export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: getTool(slug)?.name ?? "Tool" };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();
  return <ToolShowcase tool={tool} />;
}

import type { Metadata } from "next";

import { AllTools } from "@/features/tools/all-tools";

export const metadata: Metadata = { title: "All tools" };

export default function ToolsPage() {
  return <AllTools />;
}

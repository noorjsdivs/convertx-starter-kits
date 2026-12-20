"use client";

import { Settings as SettingsIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { PageContainer, PageHeader } from "@/components/common/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { AppearanceSettings } from "./appearance-settings";
import { DependencySettings } from "./dependency-settings";
import { SystemSettings } from "./system-settings";

const TABS = [
  { value: "general", label: "General", Panel: AppearanceSettings },
  { value: "dependencies", label: "Dependencies", Panel: DependencySettings },
  { value: "system", label: "System", Panel: SystemSettings },
] as const;

type TabValue = (typeof TABS)[number]["value"];

function isTab(value: string | null): value is TabValue {
  return TABS.some((t) => t.value === value);
}

export function Settings() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const requested = params.get("tab");
  const tab: TabValue = isTab(requested)
    ? requested
    : requested === "appearance"
      ? "general"
      : "general";

  return (
    <PageContainer className="flex max-w-[880px] flex-col gap-5">
      <PageHeader
        icon={<SettingsIcon />}
        title="Settings"
        description="Preferences are stored locally and applied immediately."
      />
      <Tabs
        value={tab}
        onValueChange={(value) => router.replace(`${pathname}?tab=${value}`, { scroll: false })}
      >
        <TabsList>
          {TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ value, Panel }) => (
          <TabsContent key={value} value={value} className="pt-4">
            <Panel />
          </TabsContent>
        ))}
      </Tabs>
    </PageContainer>
  );
}

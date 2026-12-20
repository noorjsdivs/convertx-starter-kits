"use client";

import { ArrowUpRight, Lock, ShieldCheck, WifiOff } from "lucide-react";

import { ExternalLink } from "@/components/common/external-link";

import { KeyValueList } from "@/components/common/key-value-list";
import { LogoMark } from "@/components/common/logo";
import { PageContainer, SectionHeading } from "@/components/common/page-header";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsDesktop, useModKey } from "@/hooks/use-platform";
import { useAppInfo } from "@/hooks/use-system-queries";
import {
  AUTHOR_URL,
  COURSE_URL,
  FULL_SOURCE_URL,
  MEDIUM_URL,
  STARTER_REPO_URL,
  SUPPORT_URL,
} from "@/lib/links";

import { SHORTCUTS } from "./shortcuts";

const PRIVACY = [
  {
    icon: WifiOff,
    title: "Offline-first",
    text: "Core features never need an internet connection.",
  },
  { icon: Lock, title: "Nothing uploaded", text: "Files are processed on this device only." },
  {
    icon: ShieldCheck,
    title: "No telemetry",
    text: "No analytics, tracking or background requests.",
  },
];

const LINKS = [
  {
    label: "Free course on YouTube",
    text: "Build ConvertX from an empty folder",
    href: COURSE_URL,
  },
  { label: "Full source code", text: "Every engine, all 14 tools", href: FULL_SOURCE_URL },
  { label: "Starter kit on GitHub", text: "This repository", href: STARTER_REPO_URL },
  { label: "Buy Me a Coffee", text: "Support and other projects", href: SUPPORT_URL },
  { label: "reactbd.com", text: "The author", href: AUTHOR_URL },
  { label: "Medium", text: "Write-ups at @reactbd", href: MEDIUM_URL },
];

export function About() {
  const desktop = useIsDesktop();
  const info = useAppInfo();
  const mod = useModKey();

  return (
    <PageContainer className="flex max-w-[880px] flex-col gap-6">
      <header className="flex items-center gap-4">
        <LogoMark className="size-12" />
        <div>
          <h1 className="text-lg font-semibold tracking-tight">ConvertX</h1>
          <p className="text-[13px] text-muted-foreground">
            Starter kit · Convert anything. Anywhere. Privately.
          </p>
        </div>
      </header>

      <div className="grid gap-2 sm:grid-cols-3">
        {PRIVACY.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-lg border border-border bg-surface p-3 shadow-card">
            <Icon className="mb-2 size-4 text-success" aria-hidden />
            <p className="text-[13px] font-medium">{title}</p>
            <p className="text-xs text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="links-heading">
        <SectionHeading>
          <span id="links-heading">Links</span>
        </SectionHeading>
        <ul className="grid gap-2 sm:grid-cols-2">
          {LINKS.map(({ label, text, href }) => (
            <li key={label}>
              <ExternalLink
                href={href}
                className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5 shadow-card transition-colors hover:border-border-strong hover:bg-elevated focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span>
                  <span className="block text-[13px] font-medium">{label}</span>
                  <span className="block text-xs text-muted-foreground">{text}</span>
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden />
              </ExternalLink>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="build-heading">
        <SectionHeading>
          <span id="build-heading">Build</span>
        </SectionHeading>
        {!desktop ? (
          <p className="text-xs text-muted-foreground">
            Running as a browser preview. Build details are reported by the desktop app.
          </p>
        ) : info.data ? (
          <KeyValueList
            items={[
              { label: "Version", value: info.data.version },
              { label: "Build", value: info.data.debugBuild ? "Development (debug)" : "Release" },
              { label: "Platform", value: `${info.data.os} · ${info.data.arch}` },
              { label: "Tauri", value: info.data.tauriVersion },
            ]}
          />
        ) : (
          <Skeleton className="h-36 w-full" />
        )}
      </section>

      <section id="shortcuts" aria-labelledby="shortcuts-heading" className="scroll-mt-4">
        <SectionHeading>
          <span id="shortcuts-heading">Keyboard shortcuts</span>
        </SectionHeading>
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface shadow-card">
          {SHORTCUTS.map(({ keys, description }) => (
            <li
              key={description}
              className="flex items-center justify-between px-3.5 py-2 text-[13px]"
            >
              {description}
              <KbdGroup>
                {keys.map((key) => (
                  <Kbd key={key}>{key === "mod" ? mod : key}</Kbd>
                ))}
              </KbdGroup>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="licenses-heading">
        <SectionHeading>
          <span id="licenses-heading">Open-source notices</span>
        </SectionHeading>
        <p className="text-xs leading-relaxed text-muted-foreground">
          ConvertX is built with Rust, Tauri, React and Next.js. A complete list of third-party
          licenses will be generated and bundled with the application before the first public
          release. FFmpeg is not bundled in development builds; your installed copy is used and its
          license terms apply.
        </p>
      </section>
    </PageContainer>
  );
}

import { Info, LayoutDashboard, LayoutGrid, type LucideIcon, Settings } from "lucide-react";

import { toolHref, toolsInGroup } from "@/features/tools/catalog";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

const toolItems = (group: "media" | "document"): NavItem[] =>
  toolsInGroup(group).map((tool) => ({
    href: toolHref(tool.id),
    label: tool.name,
    icon: tool.icon,
  }));

/** Sidebar sections. The tool pages are showcases for the full version. */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Workspace",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/tools/", label: "All Tools", icon: LayoutGrid },
    ],
  },
  { title: "Media tools", items: toolItems("media") },
  { title: "Document tools", items: toolItems("document") },
  {
    title: "Preferences",
    items: [
      { href: "/settings/", label: "Settings", icon: Settings },
      { href: "/about/", label: "About", icon: Info },
    ],
  },
];

/** Normalizes paths so `/settings` and `/settings/` compare equal. */
export function isActivePath(pathname: string, href: string): boolean {
  const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`);
  return norm(pathname) === norm(href);
}

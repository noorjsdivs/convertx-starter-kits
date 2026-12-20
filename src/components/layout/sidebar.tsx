"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SlidingIndicator } from "@/components/ui/sliding-indicator";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

import { isActivePath, NAV_SECTIONS, type NavItem } from "./nav-config";

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "relative flex shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r border-sidebar-border bg-sidebar py-2 transition-[width] duration-200 ease-out",
        collapsed ? "w-[52px]" : "w-[232px]",
      )}
    >
      <SlidingIndicator
        selector='a[aria-current="page"]'
        className="rounded-md bg-sidebar-accent shadow-card"
      />
      {NAV_SECTIONS.map((section) => (
        <div key={section.title} className="px-2 pb-3">
          {collapsed ? (
            <div className="mx-auto my-2 h-px w-5 bg-sidebar-border first:hidden" aria-hidden />
          ) : (
            <h2 className="px-2 pt-1 pb-1.5 text-2xs font-medium tracking-wider text-subtle-foreground uppercase">
              {section.title}
            </h2>
          )}
          <ul className="flex flex-col gap-px">
            {section.items.map((item) => (
              <li key={item.href}>
                <SidebarLink
                  item={item}
                  active={isActivePath(pathname, item.href)}
                  collapsed={collapsed}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarLink({
  item,
  active,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        "group relative z-[1] flex h-7 items-center gap-2.5 rounded-md px-2 text-[13px] text-sidebar-foreground transition-colors outline-none hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
        active && "font-medium text-sidebar-accent-foreground hover:bg-transparent",
        collapsed && "justify-center px-0",
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0 text-subtle-foreground transition-colors group-hover:text-sidebar-accent-foreground",
          active && "text-brand-foreground group-hover:text-brand-foreground",
        )}
        aria-hidden
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );

  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  icon,
  iconClassName,
  actions,
  badge,
  className,
}: {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  /** Overrides the icon tile's colours (defaults to the brand colour). */
  iconClassName?: string;
  actions?: ReactNode;
  badge?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-start gap-3", className)}>
      {icon && (
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg border border-border [&_svg]:size-[18px]",
            iconClassName ?? "bg-surface text-brand-foreground",
          )}
        >
          {icon}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Standard page padding and max width for the main workspace. */
export function PageContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("mx-auto w-full max-w-[1180px] px-6 py-5", className)}>{children}</div>;
}

export function SectionHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {children}
      </h2>
      {action}
    </div>
  );
}

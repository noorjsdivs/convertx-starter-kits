import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { AppError } from "@/types";

/** Inline error with a user-facing message and optional diagnostic detail. */
export function ErrorState({
  error,
  title = "Something went wrong",
  onRetry,
}: {
  error: AppError;
  title?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive-soft p-3">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{error.message}</p>
          {error.detail && (
            <details className="mt-1.5 text-2xs text-subtle-foreground">
              <summary className="cursor-default select-none hover:text-muted-foreground">
                Technical details · {error.code}
              </summary>
              <pre data-selectable className="mt-1 font-mono break-all whitespace-pre-wrap">
                {error.detail}
              </pre>
            </details>
          )}
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

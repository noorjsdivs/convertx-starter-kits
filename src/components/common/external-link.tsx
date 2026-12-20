"use client";

import type { ComponentProps, MouseEvent } from "react";
import { toast } from "sonner";

import { isDesktop, toAppError } from "@/services/ipc";
import { openLink } from "@/services/links";

/**
 * An `<a>` to an outside page. In the desktop app the click is routed to the
 * system browser (the webview never navigates away); in a browser it opens a
 * new tab as usual.
 */
export function ExternalLink({ href, onClick, ...props }: ComponentProps<"a"> & { href: string }) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || !isDesktop()) return;
    event.preventDefault();
    openLink(href).catch((error: unknown) => toast.error(toAppError(error).message));
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={handleClick} {...props} />
  );
}

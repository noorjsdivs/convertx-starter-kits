import { cn } from "@/lib/utils";

/** Loading placeholder with a light band sweeping across it. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("shimmer rounded-md bg-accent", className)}
      {...props}
    />
  );
}

export { Skeleton };

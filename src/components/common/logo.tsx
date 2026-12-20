import { cn } from "@/lib/utils";

/** The ConvertX mark: two crossing arrows forming an "X". Inline SVG, no network. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-5", className)}>
      <rect width="24" height="24" rx="6" className="fill-primary" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2">
        <path d="M7.5 7.5 16.5 16.5M16.5 12.2v4.3h-4.3" stroke="white" />
        <path
          d="M16.5 7.5 13.2 10.8M10.8 13.2 7.5 16.5M12.2 7.5h4.3v4.3"
          stroke="white"
          strokeOpacity="0.55"
        />
      </g>
    </svg>
  );
}

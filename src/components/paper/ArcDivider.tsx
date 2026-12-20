import { cn } from "@/lib/cn";

// The arc under the logo, reused as a divider. Quadratic curve; its peak is at (200, 16).
export const ARC_PATH = "M4 36 Q200 -4 396 36";

/**
 * Section divider: the logo's arc with the orange centre dot.
 * Pass a width class (e.g. "max-w-48") to replace the default max-w-sm.
 */
export function ArcDivider({ className = "max-w-sm" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 40" className={cn("h-auto w-full text-cobalt", className)} aria-hidden>
      <path d={ARC_PATH} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="200" cy="16" r="4" className="fill-pencil" />
    </svg>
  );
}

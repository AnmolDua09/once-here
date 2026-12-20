import { cn } from "@/lib/cn";
import { ARC_PATH } from "./ArcDivider";

/** Loading indicator: the orange dot travels back and forth along the logo's arc. */
export function ArcLoader({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 400 40"
      className={cn("h-auto w-40 text-cobalt", className)}
      role="status"
      aria-label={label}
    >
      <path d={ARC_PATH} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
      {/* Animated dot; hidden for people who prefer reduced motion. */}
      <circle r="7" className="fill-pencil motion-reduce:hidden">
        <animateMotion dur="1.6s" repeatCount="indefinite" path={ARC_PATH} keyPoints="0.05;0.95;0.05" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
      </circle>
      <circle cx="200" cy="16" r="7" className="fill-pencil motion-safe:hidden" />
    </svg>
  );
}

import { cn } from "@/lib/cn";

/**
 * A loose, hand-drawn arrow for onboarding hints and empty states.
 * Points right by default; rotate or flip it with classes (e.g. -scale-x-100).
 */
export function HandArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 60"
      className={cn("h-auto w-24 text-cobalt", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6 44 C 26 18, 58 8, 84 22 C 94 27, 100 32, 108 38" />
      <path d="M96 40 L 109 39 L 103 27" />
    </svg>
  );
}

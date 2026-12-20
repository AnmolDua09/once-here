import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * The official "once here" wordmark, traced to SVG from design/reference/logo-original.png
 * by scripts/trace-logo.py. The SVG keeps the exact cobalt and orange from the original.
 */
export function Logo({ className, preload = false }: { className?: string; preload?: boolean }) {
  return (
    <Image
      src="/brand/logo.svg"
      alt="once here"
      width={2172}
      height={724}
      unoptimized
      preload={preload}
      className={cn("h-auto w-full select-none", className)}
      draggable={false}
    />
  );
}

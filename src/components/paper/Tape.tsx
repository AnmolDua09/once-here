import type { TapePosition } from "@/lib/paper";
import { cn } from "@/lib/cn";

const placement: Record<TapePosition, string> = {
  top: "left-1/2 -top-3 -translate-x-1/2 -rotate-2",
  "top-left": "-left-4 -top-2 -rotate-[32deg]",
  "top-right": "-right-4 -top-2 rotate-[32deg]",
};

/** A strip of masking tape with torn ends. Purely decorative. */
export function Tape({ position = "top", className }: { position?: TapePosition; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-10 h-6 w-20 bg-tape shadow-[0_1px_1px_rgb(41_41_41/0.08)]",
        // Zig-zag clip path makes the ends look torn rather than cut.
        "[clip-path:polygon(3%_0,97%_0,100%_18%,96%_36%,100%_56%,97%_76%,100%_100%,3%_100%,0_82%,4%_62%,0_44%,3%_24%,0_6%)]",
        placement[position],
        className,
      )}
    />
  );
}

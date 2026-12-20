import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { tapeFor, tiltFor, type TapePosition } from "@/lib/paper";
import { Tape } from "./Tape";

type PolaroidProps = {
  /** Stable id (e.g. the photo's id). Decides the tilt and whether it gets tape. */
  id: string;
  /** The photo itself. A square-ish image or placeholder that fills the frame. */
  children: ReactNode;
  caption?: ReactNode;
  /** Override the automatic tape choice: a position, or false for no tape. */
  tape?: TapePosition | false;
  /** Set false in grids where people select or manage photos: straight is easier to use. */
  tilted?: boolean;
  /** Play the "drop onto the page" animation once when it appears. */
  settle?: boolean;
  className?: string;
};

/** A polaroid-style photo card: white frame, thicker bottom edge, handwritten caption. */
export function Polaroid({ id, children, caption, tape, tilted = true, settle = false, className }: PolaroidProps) {
  const tilt = tilted ? tiltFor(id) : 0;
  const tapePosition = tape === undefined ? tapeFor(id) : tape;

  return (
    <figure
      style={{ "--tilt": `${tilt}deg`, transform: `rotate(${tilt}deg)` } as CSSProperties}
      className={cn(
        "relative bg-white p-2.5 pb-1 shadow-paper transition-[box-shadow,transform] duration-200",
        "hover:shadow-lifted",
        settle && "animate-settle",
        className,
      )}
    >
      {tapePosition && <Tape position={tapePosition} />}
      <div className="relative aspect-square overflow-hidden bg-graph/40">{children}</div>
      <figcaption className="flex min-h-10 items-center px-1 font-hand text-xl leading-tight text-graphite/85">
        {caption}
      </figcaption>
    </figure>
  );
}

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { tiltFor } from "@/lib/paper";

export type CoverColour = "ink" | "kraft" | "graphite" | "graph";

const covers: Record<CoverColour, { cover: string; spine: string; text: string }> = {
  ink: { cover: "bg-ink", spine: "bg-[#000c5c]", text: "text-paper/80" },
  kraft: { cover: "bg-[#c9a77c]", spine: "bg-[#a8865c]", text: "text-graphite/70" },
  graphite: { cover: "bg-graphite", spine: "bg-black", text: "text-paper/75" },
  graph: { cover: "bg-[#dbe9f6]", spine: "bg-graph", text: "text-ink/70" },
};

type NotebookCoverProps = {
  id: string;
  title: string;
  /** Small line under the title, e.g. the event date or photo count. */
  meta?: ReactNode;
  colour?: CoverColour;
  /** Optional thumbnail pinned to the cover (already a signed URL). */
  photoUrl?: string | null;
  className?: string;
};

/** An album shown as a notebook: stitched spine, paper label with a handwritten title. */
export function NotebookCover({ id, title, meta, colour = "ink", photoUrl, className }: NotebookCoverProps) {
  const c = covers[colour];
  const tilt = tiltFor(id, 1.2);

  return (
    <div
      style={{ transform: `rotate(${tilt}deg)` } as CSSProperties}
      className={cn(
        "relative flex aspect-[4/5] w-full overflow-hidden rounded-r-[4px] rounded-l-[2px] shadow-paper",
        "transition-shadow duration-200 hover:shadow-lifted",
        c.cover,
        className,
      )}
    >
      {/* Spine with a dashed stitch line */}
      <div className={cn("relative w-[11%] shrink-0", c.spine)}>
        <div className="absolute inset-y-2 left-1/2 border-l border-dashed border-paper/40" />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4">
        {photoUrl && (
          <div className="relative -mt-2 w-[58%] rotate-2 bg-white p-1 pb-2 shadow-paper">
            <span aria-hidden className="absolute -top-2 left-1/2 z-10 h-3.5 w-12 -translate-x-1/2 -rotate-3 bg-tape" />
            {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, already a small thumbnail */}
            <img src={photoUrl} alt="" loading="lazy" className="aspect-square w-full object-cover" />
          </div>
        )}
        {/* Paper label */}
        <div className="w-full max-w-[90%] -rotate-1 rounded-[2px] bg-paper px-2 py-2 text-center sm:px-3 shadow-[0_1px_2px_rgb(41_41_41/0.25)]">
          <div className="border-y border-graph py-1">
            <p className="font-hand text-xl leading-tight text-ink [overflow-wrap:anywhere] sm:text-2xl">{title}</p>
          </div>
        </div>
        {meta && <p className={cn("text-xs font-medium tracking-wide", c.text)}>{meta}</p>}
      </div>
      {/* Subtle wear on the edge of the cover */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_100%_0%,rgb(255_255_255/0.12),transparent_55%)]" />
    </div>
  );
}

import Link from "next/link";
import type { CSSProperties } from "react";
import { Handwritten, Logo, Sparkle } from "@/components/paper";
import { CameraSketch, DrafterSketch, PencilSketch } from "@/components/paper/Sketches";
import { ButtonLink } from "@/components/ui/Button";

const delay = (ms: number) => ({ animationDelay: `${ms}ms` }) as CSSProperties;

/** Drafting construction lines behind the logo, as in the reference. Each draws itself in. */
function ConstructionLines() {
  return (
    <svg
      viewBox="0 0 1000 560"
      className="pointer-events-none absolute inset-0 h-full w-full text-graphite/45"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden
    >
      {/* big arc over the logo */}
      <path pathLength={1} className="draw-line" style={delay(100)} d="M70 470 Q500 -130 930 470" />
      {/* vertical centre line */}
      <path pathLength={1} className="draw-line" style={delay(250)} d="M500 60 V520" />
      {/* guide lines meeting below the logo */}
      <path pathLength={1} className="draw-line" style={delay(400)} d="M70 470 L500 540 L930 470" />
      {/* cross marks */}
      <g className="text-graphite/70" strokeWidth="1.2">
        <path pathLength={1} className="draw-line" style={delay(600)} d="M58 470 h24 M70 458 v24" />
        <path pathLength={1} className="draw-line" style={delay(650)} d="M918 470 h24 M930 458 v24" />
        <path pathLength={1} className="draw-line" style={delay(700)} d="M488 60 h24 M500 48 v24" />
      </g>
    </svg>
  );
}

export default function Landing() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-16">
      {/* Desk objects. Placed off the edges on small screens, like things on a real desk. */}
      <div
        className="place-object absolute -left-16 -top-6 w-56 -rotate-12 drop-shadow-[0_10px_14px_rgb(41_41_41/0.18)] sm:-left-6 sm:top-4 sm:w-72 lg:w-80"
        style={{ ...delay(200), "--from-x": "-40px", "--from-y": "-30px" } as CSSProperties}
      >
        <CameraSketch className="w-full" />
      </div>
      <div
        className="place-object absolute -bottom-2 -left-10 w-64 rotate-[150deg] drop-shadow-[0_6px_8px_rgb(41_41_41/0.2)] sm:bottom-10 sm:left-6 sm:w-80"
        style={{ ...delay(350), "--from-x": "-60px", "--from-y": "30px" } as CSSProperties}
      >
        <PencilSketch className="w-full" />
      </div>
      <div
        className="place-object absolute -bottom-16 -right-16 w-56 drop-shadow-[0_10px_14px_rgb(41_41_41/0.15)] sm:-bottom-6 sm:-right-4 sm:w-80 lg:w-96"
        style={{ ...delay(500), "--from-x": "50px", "--from-y": "40px" } as CSSProperties}
      >
        <DrafterSketch className="w-full" />
      </div>

      {/* Logo on its construction */}
      <div className="relative z-10 w-full max-w-3xl">
        <div className="relative aspect-[1000/560]">
          <ConstructionLines />
          <div className="absolute inset-x-[7%] top-[30%]">
            <div className="ink-in" style={delay(900)}>
              <Logo preload />
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-2 flex flex-col items-center gap-7 text-center sm:-mt-6">
        <Handwritten as="p" className="max-w-md text-[1.7rem] text-graphite sm:text-3xl">
          <span style={delay(1300)} className="ink-in inline-block">
            Four years. Thousands of moments.
          </span>{" "}
          <span style={delay(1550)} className="ink-in inline-block text-ink">
            We were once here.
          </span>
        </Handwritten>
        <div className="ink-in" style={delay(1800)}>
          <ButtonLink href="/login" size="lg" className="group">
            Enter our memories
            <Sparkle className="size-3.5 transition-transform duration-300 group-hover:rotate-90" />
          </ButtonLink>
        </div>
      </div>

      <footer className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-4 text-xs text-graphite/60">
        <Link href="/privacy" className="hover:text-ink">Privacy</Link>
        <Link href="/terms" className="hover:text-ink">Terms</Link>
      </footer>
    </main>
  );
}

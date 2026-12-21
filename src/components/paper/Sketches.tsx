import { cn } from "@/lib/cn";

/*
 * Ink drawings of the three desk objects from the reference image, drawn as SVG so they
 * stay sharp on any screen. Used only on the landing and login pages (decision: don't
 * repeat the camera and drafter everywhere).
 */

const ink = "#001592";

export function CameraSketch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 180" className={cn("h-auto", className)} aria-hidden fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {/* strap lugs */}
      <path d="M22 62 l-8 -4 M238 62 l8 -4" />
      {/* top plate: rewind knob, prism hump, shutter button */}
      <rect x="36" y="34" width="34" height="14" rx="3" fill="#fafaf8" />
      <path d="M38 30 h30" />
      <path d="M96 52 L108 16 H152 L164 52 Z" fill="#fafaf8" />
      <rect x="118" y="24" width="24" height="12" rx="2" fill="#c4def3" />
      <rect x="186" y="36" width="30" height="12" rx="3" fill="#fafaf8" />
      <circle cx="201" cy="31" r="5" fill="#fafaf8" />
      {/* body */}
      <rect x="20" y="50" width="220" height="112" rx="10" fill="#fafaf8" />
      {/* leatherette band */}
      <path d="M20 80 H240 M20 146 H240" />
      <g stroke="#292929" strokeWidth="1" opacity="0.35">
        {Array.from({ length: 26 }, (_, i) => (
          <path key={i} d={`M${28 + i * 8.4} 84 l-6 58`} />
        ))}
      </g>
      {/* lens: barrel rings and glass */}
      <circle cx="130" cy="113" r="50" fill="#fafaf8" />
      <circle cx="130" cy="113" r="41" />
      <circle cx="130" cy="113" r="33" fill="#292929" stroke="#292929" />
      <circle cx="130" cy="113" r="22" fill="#001592" stroke={ink} opacity="0.9" />
      <circle cx="130" cy="113" r="10" fill="#0b0b0b" stroke="none" />
      <path d="M116 99 a20 20 0 0 1 14 -6" stroke="#fafaf8" strokeWidth="3" opacity="0.8" />
      <circle cx="141" cy="104" r="3" fill="#fc6600" stroke="none" opacity="0.85" />
      {/* knurling on focus ring */}
      <g strokeWidth="1.2">
        {Array.from({ length: 36 }, (_, i) => {
          const a = (i / 36) * Math.PI * 2;
          const x1 = 130 + Math.cos(a) * 43, y1 = 113 + Math.sin(a) * 43;
          const x2 = 130 + Math.cos(a) * 48, y2 = 113 + Math.sin(a) * 48;
          return <path key={i} d={`M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`} />;
        })}
      </g>
      {/* self-timer lever */}
      <circle cx="52" cy="66" r="6" />
    </svg>
  );
}

export function PencilSketch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 44" className={cn("h-auto", className)} aria-hidden strokeLinejoin="round">
      {/* body with three visible facets */}
      <path d="M58 6 H312 V38 H58 Z" fill="#fc6600" />
      <path d="M58 6 H312 V15 H58 Z" fill="#ff8a3d" />
      <path d="M58 29 H312 V38 H58 Z" fill="#d95500" />
      <path d="M312 6 V38" stroke="#b44700" strokeWidth="2" />
      {/* sharpened wood */}
      <path d="M58 6 L14 22 L58 38 Z" fill="#e9c79b" />
      <path d="M58 6 C52 12 54 16 50 19 M58 38 C52 32 54 28 50 25" stroke="#c9a77c" strokeWidth="1.4" fill="none" />
      {/* graphite tip */}
      <path d="M28 17 L4 22 L28 27 Z" fill="#292929" />
      <path d="M58 6 H312 V38 H58 M58 6 L14 22 L58 38" stroke="#7a3000" strokeWidth="1.2" fill="none" opacity="0.6" />
    </svg>
  );
}

export function DrafterSketch({ className }: { className?: string }) {
  const ticks = (length: number, count: number) =>
    Array.from({ length: count + 1 }, (_, i) => ({ at: (i / count) * length, big: i % 5 === 0 }));
  return (
    <svg viewBox="0 0 280 280" className={cn("h-auto", className)} aria-hidden fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round">
      {/* vertical scale */}
      <rect x="168" y="10" width="30" height="168" fill="#c4def3" fillOpacity="0.35" />
      {ticks(150, 30).map((t, i) => (
        <path key={`v${i}`} d={`M168 ${22 + t.at} h${t.big ? 10 : 5}`} strokeWidth="1" />
      ))}
      {/* horizontal scale */}
      <rect x="10" y="168" width="168" height="30" fill="#c4def3" fillOpacity="0.35" />
      {ticks(150, 30).map((t, i) => (
        <path key={`h${i}`} d={`M${16 + t.at} 168 v${t.big ? 10 : 5}`} strokeWidth="1" />
      ))}
      {/* protractor head */}
      <circle cx="198" cy="198" r="46" fill="#fafaf8" fillOpacity="0.85" />
      <circle cx="198" cy="198" r="38" strokeWidth="1" />
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const r1 = i % 3 === 0 ? 38 : 42;
        return (
          <path
            key={`p${i}`}
            d={`M${(198 + Math.cos(a) * r1).toFixed(1)} ${(198 + Math.sin(a) * r1).toFixed(1)} L${(198 + Math.cos(a) * 46).toFixed(1)} ${(198 + Math.sin(a) * 46).toFixed(1)}`}
            strokeWidth="1"
          />
        );
      })}
      <circle cx="198" cy="198" r="14" fill="#d9dde6" />
      <circle cx="198" cy="198" r="6" fill="#fafaf8" />
      {/* drafting arms */}
      <path d="M212 210 L276 246" stroke="#292929" strokeWidth="11" />
      <path d="M208 220 L262 276" stroke="#292929" strokeWidth="11" />
      <circle cx="268" cy="241" r="4" fill="#d9dde6" stroke="none" />
    </svg>
  );
}

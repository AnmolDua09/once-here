import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  ArcDivider,
  ArcLoader,
  HandArrow,
  Handwritten,
  Logo,
  NotebookCover,
  Polaroid,
  Sparkle,
} from "@/components/paper";
import { Button } from "@/components/ui/Button";
import { SelectField, TextArea, TextField } from "@/components/ui/Field";
import { OnboardingForm } from "../onboarding/OnboardingForm";

export const metadata: Metadata = {
  title: "Style guide",
  robots: { index: false, follow: false },
};

const colours = [
  { name: "ink", hex: "#001592", note: "logo, headings, primary buttons", className: "bg-ink" },
  { name: "cobalt", hex: "#06269D", note: "links, lines, focus", className: "bg-cobalt" },
  { name: "pencil", hex: "#FC6600", note: "accents only", className: "bg-pencil" },
  { name: "graphite", hex: "#292929", note: "body text", className: "bg-graphite" },
  { name: "graph", hex: "#C4DEF3", note: "grid, dividers", className: "bg-graph" },
  { name: "paper", hex: "#FAFAF8", note: "background", className: "bg-paper" },
];

// Flat stand-ins for real photos until uploads exist (Phase 3).
const samplePhotos = [
  { id: "p-fest", tone: "bg-[#d9c7a7]", caption: "fest night, 2nd year" },
  { id: "p-canteen", tone: "bg-[#a9bfd4]", caption: "canteen chai ☕" },
  { id: "p-lab", tone: "bg-[#c8d3b4]", caption: "the lab that never ended" },
  { id: "p-trip", tone: "bg-[#e2b9a0]", caption: "goa, finally" },
];

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-baseline gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {note && <Handwritten className="text-xl">{note}</Handwritten>}
      </div>
      {children}
    </section>
  );
}

export default function StyleguidePage() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-16 px-5 py-12 sm:px-8">
      <header className="flex flex-col items-center gap-4 text-center">
        <Logo className="max-w-md" preload />
        <p className="text-sm text-graphite/70">Design system · Phase 1</p>
      </header>

      <Section title="Colour" note="sampled from the logo">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {colours.map((c) => (
            <li key={c.name} className="flex items-center gap-3 bg-white p-3 shadow-paper">
              <span className={`size-12 shrink-0 border border-graphite/10 ${c.className}`} />
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{c.name}</span>
                <span className="font-mono text-xs text-graphite/60">{c.hex}</span>
                <span className="text-xs text-graphite/60">{c.note}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Type">
        <div className="flex flex-col gap-3 bg-white p-6 shadow-paper">
          <h1 className="text-4xl font-semibold tracking-tight">Memories of me</h1>
          <h3 className="text-xl font-semibold">Recently shared with you</h3>
          <p className="max-w-prose leading-relaxed">
            DM Sans carries everything functional: navigation, buttons, forms and body text. It stays
            readable at small sizes on a phone.
          </p>
          <Handwritten className="text-3xl">Caveat is for the human bits, like captions and notes.</Handwritten>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Save album</Button>
          <Button variant="accent">Upload photos</Button>
          <Button variant="secondary">Cancel</Button>
          <Button variant="ghost">View all</Button>
          <Button variant="danger">Delete</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section title="Forms">
        <div className="grid max-w-xl gap-5 bg-white p-6 shadow-paper">
          <TextField label="Full name" placeholder="Priya Sharma" hint="As your friends know you." />
          <SelectField label="Branch" defaultValue="">
            <option value="" disabled>
              Choose your branch
            </option>
            <option>Computer Engineering</option>
            <option>Mechanical Engineering</option>
          </SelectField>
          <TextField label="Graduation year" inputMode="numeric" defaultValue="20" error="Enter a 4-digit year." />
          <TextArea label="Album description" placeholder="The night before the last exam…" />
        </div>
      </Section>

      <Section title="Onboarding form" note="branch appears only for engineering">
        <div className="max-w-xl bg-white p-6 shadow-paper">
          <OnboardingForm defaults={{ fullName: "", college: "", course: "", branch: "", specialization: "", gradYear: "" }} />
        </div>
      </Section>

      <Section title="Polaroids" note="tilt + tape come from the photo id">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
          {samplePhotos.map((p) => (
            <Polaroid key={p.id} id={p.id} caption={p.caption} settle>
              <div className={`size-full ${p.tone}`} />
            </Polaroid>
          ))}
        </div>
        <p className="text-sm text-graphite/60">
          In grids where you select or manage photos, the same card renders straight (tilted=false):
        </p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {samplePhotos.map((p) => (
            <Polaroid key={p.id} id={p.id} tilted={false} tape={false}>
              <div className={`size-full ${p.tone}`} />
            </Polaroid>
          ))}
        </div>
      </Section>

      <Section title="Albums" note="notebook covers">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <NotebookCover id="a1" title="Farewell 2026" meta="12 Apr · 84 photos" />
          <NotebookCover id="a2" title="Industrial visit" meta="Feb 2025" colour="kraft" />
          <NotebookCover id="a3" title="Hostel nights" meta="4 years" colour="graphite" />
          <NotebookCover id="a4" title="Techfest" meta="Oct 2024" colour="graph" />
        </div>
      </Section>

      <Section title="Marks and motifs">
        <div className="flex flex-wrap items-center gap-10 bg-white p-6 shadow-paper">
          <div className="flex items-center gap-2">
            <Sparkle label="New" />
            <span className="text-sm">3 new memories</span>
          </div>
          <div className="flex items-end gap-2">
            <Handwritten className="text-2xl">start here</Handwritten>
            <HandArrow />
          </div>
          <ArcLoader />
        </div>
        <ArcDivider className="mx-auto max-w-sm" />
      </Section>
    </main>
  );
}

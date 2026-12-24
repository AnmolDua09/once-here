"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { BRANCHES, COURSES, gradYearOptions } from "@/lib/profile-options";
import { completeOnboarding, type OnboardingState } from "./actions";

type Defaults = {
  fullName: string;
  college: string;
  course: string;
  branch: string;
  specialization: string;
  gradYear: string;
};

export function OnboardingForm({ defaults, years }: { defaults: Defaults; years?: number[] }) {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(completeOnboarding, {});
  const [course, setCourse] = useState(defaults.course);
  const [branch, setBranch] = useState(defaults.branch);
  const e = state.errors ?? {};

  const isEngineering = course === "engineering";
  const needsSpecialization = isEngineering && branch === "other";

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <TextField label="Full name" name="fullName" defaultValue={defaults.fullName} autoComplete="name" required error={e.fullName} />
      <TextField
        label="College"
        name="college"
        defaultValue={defaults.college}
        placeholder="e.g. ABC Institute of Technology, Pune"
        required
        error={e.college}
      />

      <SelectField label="Course" name="course" value={course} onChange={(ev) => setCourse(ev.target.value)} required error={e.course}>
        <option value="" disabled>
          Choose your course
        </option>
        {COURSES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </SelectField>

      {isEngineering && (
        <SelectField label="Branch" name="branch" value={branch} onChange={(ev) => setBranch(ev.target.value)} required error={e.branch}>
          <option value="" disabled>
            Choose your branch
          </option>
          {BRANCHES.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </SelectField>
      )}

      {needsSpecialization && (
        <TextField label="Your branch" name="specialization" defaultValue={defaults.specialization} placeholder="e.g. Civil, ECE, Chemical" required error={e.specialization} />
      )}

      {course && !isEngineering && (
        <TextField
          label="Specialization (optional)"
          name="specialization"
          defaultValue={defaults.specialization}
          placeholder="e.g. Finance, Physics"
          error={e.specialization}
        />
      )}

      <SelectField label="Graduation year" name="gradYear" defaultValue={defaults.gradYear} required error={e.gradYear}>
        <option value="" disabled>
          Choose year
        </option>
        {(years ?? gradYearOptions()).map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </SelectField>

      <div className="border-l-2 border-graph bg-graph/20 px-4 py-3 text-sm leading-relaxed text-graphite/80">
        <p className="font-medium text-graphite">How your photos stay private</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>Signing up doesn&apos;t list you anywhere. Friends see your photos only when you connect or share.</li>
          <li>Location data is removed from every photo you upload.</li>
          <li>Face matching is off unless you turn it on later, and you can delete that data any time.</li>
        </ul>
        <label className="mt-3 flex items-start gap-2.5 text-graphite">
          <input type="checkbox" name="acceptTerms" className="mt-0.5 size-4 accent-ink" defaultChecked={false} />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="text-ink underline underline-offset-2">Terms</Link> and{" "}
            <Link href="/privacy" target="_blank" className="text-ink underline underline-offset-2">Privacy Policy</Link>. I&apos;ll only
            upload photos I have the right to share, and respect friends who ask me to remove one.
          </span>
        </label>
        {e.acceptTerms && <p className="mt-1 text-red-700">{e.acceptTerms}</p>}
      </div>

      {e.form && (
        <p role="alert" className="text-sm text-red-700">
          {e.form}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Open my notebook"}
      </Button>
    </form>
  );
}

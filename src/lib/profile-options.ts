/**
 * Choices for the onboarding form. The `value`s must match the CHECK constraints in
 * supabase/migrations/0001_profiles.sql. Add an option in both places.
 */
export const COURSES = [
  { value: "engineering", label: "Engineering (B.Tech / B.E.)" },
  { value: "computer_applications", label: "Computer Applications (BCA / MCA)" },
  { value: "science", label: "Science (B.Sc / M.Sc)" },
  { value: "commerce", label: "Commerce (B.Com / M.Com)" },
  { value: "management", label: "Management (BBA / MBA)" },
  { value: "arts", label: "Arts (BA / MA)" },
  { value: "other", label: "Other" },
] as const;

export const BRANCHES = [
  { value: "cse", label: "CSE (Computer Science)" },
  { value: "aids", label: "AI & DS (AI and Data Science)" },
  { value: "aiml", label: "AI & ML (AI and Machine Learning)" },
  { value: "mechanical", label: "Mechanical" },
  { value: "electrical", label: "Electrical" },
  { value: "other", label: "Others" },
] as const;

export type Course = (typeof COURSES)[number]["value"];
export type Branch = (typeof BRANCHES)[number]["value"];

export const courseLabel = (v: string | null) => COURSES.find((c) => c.value === v)?.label ?? null;
export const branchLabel = (v: string | null) => BRANCHES.find((b) => b.value === v)?.label ?? null;

/** Graduation years offered in the form: a few years back and ahead of now. */
export function gradYearOptions(now = new Date()): number[] {
  const y = now.getFullYear();
  return Array.from({ length: 10 }, (_, i) => y - 4 + i);
}

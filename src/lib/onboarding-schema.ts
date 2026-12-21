import { z } from "zod";
import { BRANCHES, COURSES } from "./profile-options";

const courseValues = COURSES.map((c) => c.value) as [string, ...string[]];
const branchValues = BRANCHES.map((b) => b.value) as [string, ...string[]];

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is too short.`)
    .max(max, `${label} is too long.`);

/**
 * Validates the onboarding form. Rules:
 * - Engineering students must pick a branch; "Others" needs a specialization typed in.
 * - Everyone else has no branch, and may optionally type a specialization.
 * The database enforces the same rules with CHECK constraints, in case this is bypassed.
 */
export const onboardingSchema = z
  .object({
    fullName: trimmed(2, 80, "Name"),
    college: trimmed(2, 120, "College name"),
    course: z.enum(courseValues, { message: "Choose your course." }),
    branch: z.string().optional(),
    specialization: z.string().trim().max(80, "Specialization is too long.").optional(),
    gradYear: z.coerce.number({ message: "Choose your graduation year." }).int().min(2000).max(2040),
    acceptTerms: z.literal("on", { message: "Please agree to continue." }),
  })
  .superRefine((v, ctx) => {
    if (v.course === "engineering") {
      if (!v.branch || !branchValues.includes(v.branch)) {
        ctx.addIssue({ code: "custom", path: ["branch"], message: "Choose your branch." });
      } else if (v.branch === "other" && (!v.specialization || v.specialization.length < 2)) {
        ctx.addIssue({ code: "custom", path: ["specialization"], message: "Tell us your branch." });
      }
    }
    if (v.specialization && v.specialization.length > 0 && v.specialization.length < 2) {
      ctx.addIssue({ code: "custom", path: ["specialization"], message: "Specialization is too short." });
    }
  })
  .transform((v) => {
    const isEngineering = v.course === "engineering";
    return {
      full_name: v.fullName,
      college: v.college,
      course: v.course,
      branch: isEngineering ? v.branch! : null,
      // Engineering: only kept when branch is "Others". Other courses: optional free text.
      specialization: (isEngineering && v.branch !== "other") || !v.specialization ? null : v.specialization,
      grad_year: v.gradYear,
    };
  });

export type OnboardingFieldErrors = Partial<Record<"fullName" | "college" | "course" | "branch" | "specialization" | "gradYear" | "acceptTerms" | "form", string>>;

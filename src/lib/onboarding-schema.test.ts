import { describe, expect, it } from "vitest";
import { onboardingSchema } from "./onboarding-schema";

const base = { fullName: "Priya Sharma", college: "ABC Institute of Technology", gradYear: "2026", acceptTerms: "on" };

describe("onboardingSchema", () => {
  it("requires a branch for engineering", () => {
    const r = onboardingSchema.safeParse({ ...base, course: "engineering" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["branch"]);
  });

  it("accepts engineering with a branch and drops any specialization", () => {
    const r = onboardingSchema.safeParse({ ...base, course: "engineering", branch: "cse", specialization: "ignored" });
    expect(r.success && r.data).toMatchObject({ course: "engineering", branch: "cse", specialization: null, grad_year: 2026 });
  });

  it("requires a typed branch when engineering branch is Others", () => {
    expect(onboardingSchema.safeParse({ ...base, course: "engineering", branch: "other" }).success).toBe(false);
    const r = onboardingSchema.safeParse({ ...base, course: "engineering", branch: "other", specialization: "Civil" });
    expect(r.success && r.data.specialization).toBe("Civil");
  });

  it("never stores a branch for non-engineering courses", () => {
    const r = onboardingSchema.safeParse({ ...base, course: "commerce", branch: "cse", specialization: "Finance" });
    expect(r.success && r.data).toMatchObject({ branch: null, specialization: "Finance" });
  });

  it("allows non-engineering without a specialization", () => {
    const r = onboardingSchema.safeParse({ ...base, course: "arts", specialization: "" });
    expect(r.success && r.data.specialization).toBeNull();
  });

  it("rejects an unknown course and missing consent", () => {
    expect(onboardingSchema.safeParse({ ...base, course: "medicine" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...base, course: "arts", acceptTerms: undefined }).success).toBe(false);
  });
});

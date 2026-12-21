import type { Metadata } from "next";
import { HandArrow, Handwritten } from "@/components/paper";
import { requireProfile } from "@/lib/auth";
import { gradYearOptions } from "@/lib/profile-options";
import { OnboardingForm } from "./OnboardingForm";

export const metadata: Metadata = { title: "Your page" };

export default async function OnboardingPage() {
  const profile = await requireProfile();
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 py-10 sm:py-16">
      <div className="mb-8">
        <Handwritten as="p" className="text-3xl">
          hi{firstName ? ` ${firstName}` : ""}! first page of the notebook…
        </Handwritten>
        <h1 className="mt-2 text-2xl font-semibold">Tell your friends who you are</h1>
        <HandArrow className="ml-6 mt-1 w-16 rotate-[70deg]" />
      </div>
      <div className="bg-white p-6 shadow-paper sm:p-8">
        <OnboardingForm
          years={gradYearOptions()}
          defaults={{
            fullName: profile.full_name ?? "",
            college: profile.college ?? "",
            course: profile.course ?? "",
            branch: profile.branch ?? "",
            specialization: profile.specialization ?? "",
            gradYear: profile.grad_year ? String(profile.grad_year) : "",
          }}
        />
      </div>
    </main>
  );
}

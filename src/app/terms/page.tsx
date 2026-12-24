import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        once here is a free, non-commercial project for sharing college memories with friends. By
        signing in you agree to these terms and to the <Link href="/privacy" className="text-ink underline underline-offset-4">Privacy Policy</Link>.
      </p>

      <h2>Who can use it</h2>
      <ul>
        <li>You must be 18 or older and sign in with your own Google account.</li>
        <li>One account per person. Don&apos;t pretend to be someone else.</li>
      </ul>

      <h2>Your photos</h2>
      <ul>
        <li>
          You keep all rights to the photos you upload. You give once here permission only to store
          them and show them to the people you choose to share them with.
        </li>
        <li>Only upload photos you took, or that you have the right to share.</li>
        <li>
          Respect the people in your photos. If someone asks you to remove a photo of them, please
          do. They can also remove their own tag at any time.
        </li>
      </ul>

      <h2>Not allowed</h2>
      <ul>
        <li>Nudity or sexual content, or anything involving minors in any such way.</li>
        <li>Photos meant to bully, harass, humiliate or threaten anyone.</li>
        <li>Content that is illegal, or that you don&apos;t have the right to share.</li>
        <li>Trying to access other people&apos;s photos or accounts, or to break or overload the service.</li>
        <li>Using the service for advertising or any commercial purpose.</li>
      </ul>
      <p>Content that breaks these rules may be removed, and the account may be suspended.</p>

      <h2>Reporting a photo</h2>
      <p>
        If a photo of you, or one that breaks these rules, has been shared, use Report in the photo viewer or contact <ContactLine /> and it
        will be reviewed and removed if needed.
      </p>

      <h2>The service</h2>
      <ul>
        <li>
          once here is a student project, provided &quot;as is&quot; and free of charge. It may have
          downtime, change, or be shut down. If it is going to close, you&apos;ll get notice so you
          can download your photos.
        </li>
        <li>Each person can upload up to 150 photos.</li>
        <li>Keep your own copies of photos that matter to you. We can&apos;t promise data will never be lost.</li>
        <li>To the extent the law allows, the project isn&apos;t liable for any loss arising from using it.</li>
      </ul>

      <h2>Leaving</h2>
      <p>
        You can stop using once here at any time. You can delete your account and everything you
        uploaded in Settings.
      </p>

      <h2>Changes to these terms</h2>
      <p>If these terms change, the date at the top will change and signed-in users will be told in the app.</p>
    </LegalPage>
  );
}

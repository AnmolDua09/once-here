import type { Metadata } from "next";
import { ContactLine, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        once here is a small, non-commercial photo-sharing project made by a student for graduating
        friends. This page explains exactly what it collects, why, and what you can do about it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>From Google sign-in:</strong> your name, email address and profile picture. We
          ask Google only for basic profile and email access. We can&apos;t see your Gmail, contacts,
          Drive or anything else in your Google account, and we never post anything for you.
        </li>
        <li>
          <strong>What you tell us:</strong> your college, course, branch or specialization, and
          graduation year.
        </li>
        <li>
          <strong>Photos you upload</strong>, with optional captions, album names, descriptions and dates.
        </li>
        <li>
          <strong>Activity in the app:</strong> friend requests, who is tagged in which photo,
          notifications, photo reports, and a record of when you agreed to these terms.
        </li>
      </ul>

      <h2>What we do to your photos</h2>
      <ul>
        <li>
          Before a photo leaves your device, it is resized (to at most 2560 pixels) and re-saved.
          This removes hidden metadata such as GPS location and camera details.
        </li>
        <li>We keep the resized copy and a small thumbnail, not your original file.</li>
        <li>Photos are stored privately. They are never public and can&apos;t be found by search engines.</li>
      </ul>

      <h2>Who can see what</h2>
      <ul>
        <li>
          Signing up doesn&apos;t list you anywhere. Someone who already knows your email can send you a friend
          request, and will then see your name, picture and college.
        </li>
        <li>Your profile (name, picture, college) is visible only to your friends and to people you have a pending friend request with.</li>
        <li>An album you set to &quot;Only me&quot; is visible only to you, except photos in which you tag a friend: that friend can see those photos.</li>
        <li>An album you set to &quot;All my friends&quot; is visible to everyone you&apos;ve accepted as a friend.</li>
        <li>If someone tags you in a photo, you can see it and download it, and you can remove yourself at any time.</li>
        <li>Photos are shown through links that expire within minutes.</li>
      </ul>

      <h2>Face recognition</h2>
      <p>
        once here does not currently use face recognition. If an optional face-matching feature is
        added later, it will be off by default, used only if you turn it on yourself, and you will
        be able to delete that data at any time. This policy will be updated before that happens.
      </p>

      <h2>Services we use</h2>
      <ul>
        <li><strong>Supabase</strong> stores the database, sign-in sessions and photos.</li>
        <li><strong>Vercel</strong> hosts the website.</li>
        <li><strong>Google</strong> handles sign-in.</li>
      </ul>
      <p>
        We don&apos;t sell or rent your data, show ads, use analytics or tracking cookies, or share
        your data with anyone else. The only cookies are the ones that keep you signed in.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Your data stays until you delete it. Deleting a photo or album removes the files and their
        records. Removing yourself from a photo takes it out of your memories. You can delete your
        whole account and everything you uploaded at any time in Settings.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>Edit your profile, or delete your account, in Settings.</li>
        <li>Report a photo from the photo viewer. The uploader isn&apos;t told who reported it.</li>
        <li>Delete any photo or album you uploaded.</li>
        <li>Remove yourself from any photo someone tagged you in.</li>
        <li>Unfriend anyone, which stops them seeing your friends-only albums.</li>
        <li>Ask for a copy of your data, a correction, or deletion by contacting <ContactLine />.</li>
      </ul>

      <h2>Children</h2>
      <p>once here is meant for college students aged 18 and over.</p>

      <h2>Changes</h2>
      <p>
        If this policy changes in a way that matters, the date at the top will change and signed-in
        users will be told in the app.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, or a photo of you that you want taken down: <ContactLine />.
      </p>
    </LegalPage>
  );
}

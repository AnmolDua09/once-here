# Deploying once here to Vercel

About 10 minutes, free. Vercel builds the app from GitHub, so every `git push` redeploys it.

## Before you start

- All five SQL migrations (`0001`–`0005`) have been run in Supabase.
- Signing in works on `http://localhost:3000`.
- The code is committed and pushed to `https://github.com/AnmolDua09/once-here`.

## 1. Import the project into Vercel

1. Go to https://vercel.com/new and sign in with GitHub.
2. Find **once-here** and click **Import**. If it isn't listed, choose **Adjust GitHub App
   Permissions** and give Vercel access to that repository.
3. Framework preset: **Next.js** (detected automatically). Leave the build settings as they are.
4. Open **Environment Variables** and add these two, copied from your `.env.local`:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://vomcngotshfcrpmotcqq.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | your `sb_publishable_…` key |

   Don't add the Supabase secret / service_role key. The app doesn't use it.
5. Click **Deploy**. When it finishes, copy your URL, e.g. `https://once-here.vercel.app`.

## 2. Tell Supabase about the new address

In Supabase: **Authentication → URL Configuration**.

- **Site URL:** `https://<your-app>.vercel.app`
- **Redirect URLs:** keep `http://localhost:3000/auth/callback` and add
  `https://<your-app>.vercel.app/auth/callback`

Without this, Google sign-in on the live site comes back to localhost or fails.

## 3. Tell Google about the new address

In Google Cloud Console: **APIs & Services → Credentials → your OAuth client**.

- **Authorized JavaScript origins:** add `https://<your-app>.vercel.app`
- **Authorized redirect URIs:** no change. It stays `https://vomcngotshfcrpmotcqq.supabase.co/auth/v1/callback`.

Also check **OAuth consent screen → Audience**:

- **In production:** anyone can sign in.
- **Testing:** only the emails listed under *Test users* can sign in (up to 100). Either
  publish the app, or add your friends' emails there.

## 4. Check the live site

On your phone (mobile data, not Wi-Fi, to be sure it's really live):

1. Open the URL, tap **Enter our memories → Continue with Google**.
2. Finish onboarding, create an album, upload 2–3 photos.
3. Ask one friend to sign up. Add each other on **Friends**, tag them in a photo, and check
   it appears in their **Me** tab and **Inbox**.

## Updating the site later

```bash
git add -A
git commit -m "Describe the change"
git push
```

Vercel builds and deploys automatically in about a minute. If a build fails, the previous
version stays live; open the deployment in the Vercel dashboard to see the error.

## If something goes wrong

| Symptom | Fix |
|---|---|
| Sign-in on the live site ends on `localhost` | Supabase **Site URL** / **Redirect URLs** still point to localhost (step 2) |
| `Error 400: redirect_uri_mismatch` from Google | Redirect URI in Google must be exactly the Supabase `/auth/v1/callback` URL |
| "Access blocked: this app's request is invalid" / "app not verified" | Publish the consent screen or add the friend as a test user (step 3) |
| Page shows "Missing Supabase settings" | Environment variables missing in Vercel. Add them, then **Redeploy** |
| Friend signs in but sees an error about their profile | Migration `0003_grants.sql` wasn't run |
| Uploads fail on the live site but work locally | Check `0002_albums_photos.sql` ran (it creates the `photos` storage bucket) |

## Limits to keep in mind (free tiers)

- Supabase free: 1 GB file storage. At about 1 MB per photo that's roughly 900 photos
  across everyone. Watch **Project Settings → Usage**.
- Supabase pauses free projects after a week with no activity. Opening the site wakes it, but
  the first load can take a few seconds.
- Vercel Hobby is free for personal, non-commercial projects like this one.

## Switching the Google consent screen to production

Google Cloud Console → **Google Auth Platform** (or APIs & Services → OAuth consent screen).

1. **Branding:**
   - App name: `once here`
   - User support email and developer contact: your email
   - Application home page: `https://<your-app>.vercel.app`
   - Privacy policy: `https://<your-app>.vercel.app/privacy`
   - Terms of service: `https://<your-app>.vercel.app/terms`
   - Authorized domains: `<your-app>.vercel.app`
   - App logo: leave it empty. Uploading a logo makes Google require a brand verification
     review, which can take days.
2. **Data access:** only `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`.
   These are non-sensitive scopes, so no app verification is needed.
3. **Audience → Publish app → Confirm.** Publishing status becomes **In production**, and any
   Google account can sign in.

The privacy and terms links must load on the live site before you save, because Google
checks them. Set `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel so the pages show a real contact
address, then redeploy.

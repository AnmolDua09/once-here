# Setting up Supabase and Google sign-in

About 15 minutes, all free. Do the steps in order.

## 1. Create the Supabase project

1. Go to https://supabase.com, then **New project**.
2. Pick a name (e.g. `once-here`), set a strong database password (save it in a password
   manager), and choose the region closest to you (e.g. Mumbai, `ap-south-1`).
3. When it's ready, go to **Project Settings → API Keys** and copy the **publishable** key.
   Get the **Project URL** from **Project Settings → Data API**.
4. Put both in `.env.local`, replacing the placeholders:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   Never copy the **secret** (service_role) key into this app.

## 2. Create the database tables

1. In Supabase, open **SQL Editor → New query**.
2. Paste all of `supabase/migrations/0001_profiles.sql` and click **Run**.
3. Check **Table Editor**: you should see `profiles` and `consent_records`.

## 3. Create the Google OAuth client

1. Go to https://console.cloud.google.com and create a project (e.g. `once-here`).
2. **APIs & Services → OAuth consent screen** (also called Google Auth Platform → Branding):
   - App name: `once here`. Support email: yours. User type: **External**.
   - Scopes: only the defaults (`email`, `profile`, `openid`).
   - **Publish the app** (Audience → Publish). While it's in *Testing*, only test users you
     list by email can sign in. Basic scopes don't need Google's verification review.
3. **Clients → Create client → Web application**:
   - **Authorized JavaScript origins:** `http://localhost:3000` (add your Vercel URL later)
   - **Authorized redirect URIs:** `https://<your-ref>.supabase.co/auth/v1/callback`
     (Supabase also shows this exact URL on its Google provider page)
4. Copy the **Client ID** and **Client secret**.

## 4. Turn on Google in Supabase

1. **Authentication → Sign In / Providers → Google**: enable it, paste the Client ID and
   secret, then **Save**.
2. **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` for now (change it to your Vercel URL when you deploy)
   - **Redirect URLs:** add `http://localhost:3000/auth/callback`. After deploying, also add
     `https://<your-app>.vercel.app/auth/callback`.

## 5. Try it

```bash
npm run dev
```

Open http://localhost:3000, then **Enter our memories → Continue with Google**. You should land
on onboarding, and after saving, on your home page. In Supabase **Table Editor → profiles**, your
row should show `onboarded_at` filled in.

## If something goes wrong

| Symptom | Likely cause |
|---|---|
| Google says `redirect_uri_mismatch` | The redirect URI in Google Cloud isn't exactly `https://<ref>.supabase.co/auth/v1/callback` |
| You end up on `/login?error=callback` | `http://localhost:3000/auth/callback` is missing from Supabase Redirect URLs, or you used port 3001 |
| "Missing Supabase settings" error | `.env.local` still has placeholders. Restart `npm run dev` after editing it. |
| Google says "Access blocked: app not verified / testing" | The consent screen is still in Testing: publish it, or add your friends as test users |

# Project status

_Last updated: 24 Dec 2026_

## Phases

| Phase | Status |
|---|---|
| 0. Requirements and architecture | ✅ Agreed |
| 1. Project setup and visual design system | ✅ Done |
| 2. Landing page, authentication, onboarding | ✅ Live at once-here.vercel.app |
| 3. Database, storage, album management | ✅ Live, confirmed with real accounts |
| 4. Photo sharing, permissions, notifications | ✅ Live, confirmed with two real accounts |
| 5. Local face recognition proof of concept | 🟡 Built in `face-worker/`; logic tested, accuracy not measured yet |
| 6. Face recognition integration | Not started |
| 7. Testing, security, deployment | 🟡 In progress: database access tests, reports, account deletion |

## Run these SQL files in Supabase (SQL Editor), in order

1. `0001_profiles.sql` (done)
2. `0002_albums_photos.sql`
3. `0003_grants.sql`: fixes the "signed in but sent back to login" loop, and backfills profiles
4. `0004_sharing.sql`
5. `0005_fixes_reports_deletion.sql`: **required**. Without it, creating an album fails.

## Safety and downloads (added 24 Dec)

**Tested:**
- `tests/db/`: the real migrations run in an in-memory Postgres (PGlite), acting as an uploader,
  a friend, a stranger, a banned user and a signed-out visitor. 12 tests. Supabase's own auth and
  storage services are replaced by small stand-ins there.
- In the browser with sample photos: selecting, filters by year/uploader/album, report menu.

**Confirmed by the owner on the live site (24 Dec):** sign-in, albums, tagging, download and reporting.
**Not yet tried live:** deleting an account from Settings.

Reports are reviewed by hand in Supabase: Table Editor → `reports`. Nothing emails you about them.

## Phase 4: what exists

**Tested:** lint, typecheck, production build. Nothing below has run against the database yet.

- **Friends:** add by exact email (the reply does reveal whether that email has an account), accept,
  decline, remove, cancel. Sending a request to someone who already asked you accepts it.
- **Tagging:** the uploader taps friends' names in the photo viewer. Tagging shares the photo
  with that friend and notifies them; untagging takes it back.
- **Album visibility:** "Only me" or "All my friends".
- **Memories of me:** photos friends tagged you in, with a viewer, download, and "Remove me".
- **Inbox:** friend requests (accept/decline inline), accepted requests, tags. Opening it marks
  everything read; the nav shows a ✦ star for unread.
- **Home:** recently shared with you, and albums friends have shared.
- **Database:** `can_view_photo` now covers owner, tagged, or friends-visible album.
  Tag/accept/notify happen inside database functions, so they're all-or-nothing.

**Not built yet:** "that's me" requests.

## Phase 3: what exists

Run `supabase/migrations/0002_albums_photos.sql` after 0001.

**Tested:** lint, typecheck, production build, 3 unit tests for image sizing, signed-out
redirects for `/albums` pages.

**Written but not yet tested** (needs Supabase):
- Albums: create, edit name/description/date, delete (files deleted first, then rows).
- Upload: pick up to 50 photos → browser resizes to ≤2560 px JPEG + ≈480 px thumbnail,
  removing EXIF/GPS → server issues signed upload URLs → browser uploads straight to storage →
  server checks size/type and marks the photo ready. Per-file status, progress bar, retry failed.
- Duplicate detection (SHA-256 of the original file per person), 150-photo quota (database trigger).
- Album page: polaroid grid, 60 per page, full-screen viewer (arrows/Esc), download, delete photo.
- Private bucket with storage RLS: files readable only through `can_view_photo()`.

**Known limits:**
- HEIC files only work in Safari (iPhones usually convert to JPEG when uploading from Photos).
- The server checks file type and size, not the pixels, so someone could bypass the browser
  step and upload a JPEG that still has its own location data. Stricter server-side
  re-encoding is planned for Phase 7.
- Manual tagging needs a list of friends, so it moves to Phase 4 with connections.

## Phase 2: what exists

**Tested:**
- Landing page: construction lines draw in, logo inks in, ink drawings of camera, pencil and
  drafter. Checked at desktop and 375 px mobile.
- Login page with "Continue with Google"; signed-out visits to protected pages redirect to `/login`.
- Onboarding form: name, college (typed by each user), course, branch only for engineering
  (CSE, AI & DS, AI & ML, Mechanical, Electrical, Others → type it), optional specialization
  for other courses, graduation year, consent checkbox. Conditional fields checked in the browser.
- Form validation rules: 6 unit tests (`src/lib/onboarding-schema.test.ts`).
- Lint, typecheck, production build.

**Written but not yet tested** (needs a real Supabase project and Google client;
see [docs/setup-supabase-google.md](docs/setup-supabase-google.md)):
- Google sign-in round trip, session cookies, sign-out.
- `supabase/migrations/0001_profiles.sql`: tables, automatic profile creation on sign-up,
  RLS policies, column-level update permissions, CHECK constraints.
- Saving onboarding and recording terms consent; `/home` greeting.
- Banned-user redirect.

**Deferred:** custom profile photo upload (uses the Google photo for now; uploads arrive with
storage in Phase 3). Face enrollment (Phase 6).

## Phase 1: what exists

**Tested** (by automated checks or in the browser):
- Next.js 16.5.3 + React 19.3 + TypeScript + Tailwind 4.3 project; lint, typecheck and production build pass.
- Design tokens (colours sampled from the logo, fonts, shadows) in `src/app/globals.css`.
- Graph-paper background (CSS only) with a faint paper-grain texture behind the content.
- `public/brand/logo.svg`, traced from the original PNG (7 KB, exact brand colours).
- Components: `Logo`, `Polaroid`, `Tape`, `NotebookCover`, `Handwritten`, `Sparkle`,
  `ArcDivider`, `ArcLoader`, `HandArrow`, `Button`/`ButtonLink`, `TextField`, `TextArea`, `SelectField`.
- `/styleguide` page showing all of the above; checked at desktop and 375 px mobile widths.
- Unit tests for the deterministic tilt/tape helper (`src/lib/paper.test.ts`, 6 passing).
- App icon (orange star on ink).

**Not yet tested:**
- On a real phone (iOS Safari, Android Chrome); only the browser's mobile emulation so far.
- Reduced-motion behaviour (code is in place, not yet checked with the OS setting turned on).

## To do now

- [ ] Create the Supabase project and Google OAuth client ([guide](docs/setup-supabase-google.md))
- [ ] Sign in once yourself to confirm the flow works

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Open sign-up** for any Google account (not invite-only) | Your call. Compensated by: nothing is visible to an account until someone connects with or shares with it. |
| D2 | Album visibility is `private` or `friends`; no site-wide visibility | Open sign-up means "logged in" ≠ "trusted". |
| D3 | Face matching only compares against opted-in people **connected to the uploader** | Prevents strangers enrolling to be matched against everyone's photos. |
| D4 | Owner confirming a tag or face match **is** the share; access requests only for private albums | Removes a redundant double approval. |
| D5 | Only the owner tags; others can say "that's me" | Owner stays in control of their photos. |
| D6 | Store a 2560 px EXIF-stripped copy + thumbnail, not untouched originals | Fits free storage; no GPS leaks. |
| D7 | Supabase Storage in development → Cloudflare R2 before bulk uploads | 1 GB free on Supabase vs 10 GB free on R2. |
| D8 | Hosted Supabase dev project, no local Docker | Your Mac has 8 GB RAM. |
| D9 | In-app notifications only in v1 | No email provider needed. |
| D10 | Quota: 150 photos per person (configurable) | Keeps the free tier safe with open sign-up. |
| D11 | Free `*.vercel.app` domain | No cost; can add a domain later. |
| D12 | Colours taken from the logo: ink `#001592`, pencil `#FC6600` | Brief's `#06269D` kept as `cobalt` for links/lines. |
| D13 | Logo motifs as UI: the star marks "new", the arc+dot is the divider and loader | Branded without repeating the camera/drafter everywhere. |
| D14 | Photo tilt and tape are derived from the photo id (hash), not random | Same look every load; server and client render identically. |
| D15 | Vitest for unit tests; Playwright added in Phase 4 for end-to-end tests | Add tools when there's something for them to test. |
| D16 | Next.js Cache Components turned off | Nearly every page depends on who's logged in; classic dynamic rendering is simpler to reason about. |
| D17 | No fixed college: each user types theirs; branch dropdown only for engineering | Your call. Values are checked in both the form and the database. |
| D18 | Desk objects drawn as ink SVGs, not cut out of the reference photo | Sharp on every screen; fits the "technical drawing on graph paper" look. |
| D19 | Google profile photo used as the avatar for now | Profile photo upload needs storage (Phase 3). |
| D21 | No service-role key in the web app at all; storage RLS policies let the user's own session sign URLs | One less secret to leak; the database decides access to files too. |
| D22 | Browser does resizing and EXIF stripping; server verifies size and type | Vercel's ~4.5 MB request limit, and free CPU on the phone. |
| D23 | Sign-in loop fix: explicit GRANTs for every table (0003) | This Supabase project doesn't auto-grant table access to signed-in users. |
| D24 | Tagging a friend = sharing with them; no separate approval step | Agreed in D4. The tagged person can always remove themselves. |
| D28 | Face test uses OpenCV 4.14, not 5 | OpenCV 5 needs a different YuNet file; 4.x runs the published one as it is. |
| D26 | Database rules tested with PGlite, no Docker | Light enough for an 8 GB Mac; caught the album-creation bug. |
| D27 | Friend requests reveal whether an email has an account | Lets friends spot typos; requires already knowing the exact email. |
| D25 | Friend requests by exact email only | No public directory of users, since sign-up is open. |
| D20 | Users can update only specific profile columns (column-level GRANT) | Stops anyone setting `is_banned` or `email` through the API with their own token. |

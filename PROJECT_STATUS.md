# Project status

_Last updated: 20 Dec 2026_

## Phases

| Phase | Status |
|---|---|
| 0. Requirements and architecture | ✅ Agreed |
| 1. Project setup and visual design system | ✅ Built, checked in the browser (desktop + 375 px mobile) |
| 2. Landing page, authentication, onboarding | ⏳ Next |
| 3. Database, storage, album management | Not started |
| 4. Photo sharing, permissions, notifications | Not started |
| 5. Local face recognition proof of concept | Not started |
| 6. Face recognition integration | Not started |
| 7. Testing, security, deployment | Not started |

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

## Remaining before Phase 2

- [ ] Your college's branch names and allowed graduation years
- [ ] Farewell date (decides whether face matching ships in v1 or v1.1)
- [ ] Higher-resolution landing reference, if one exists (the camera/drafter cut-outs are soft on desktop at 1672 × 941)
- [ ] Create a Supabase project and a Google Cloud OAuth client (I'll give exact steps in Phase 2)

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

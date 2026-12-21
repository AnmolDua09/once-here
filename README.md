# once here

> Four years. Thousands of moments. We were once here.

A private, collaborative photo-sharing app for graduating college students: find the photos
of you that live on your friends' phones, and keep them.

**Status:** Phase 2 (landing, Google sign-in, onboarding). See [PROJECT_STATUS.md](PROJECT_STATUS.md)
for what's done and what's next, and [docs/architecture.md](docs/architecture.md) for how it works.

## Stack

| Layer | Choice |
|---|---|
| Web app | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 (tokens in `src/app/globals.css`) |
| Fonts | DM Sans (interface), Caveat (handwriting), self-hosted via `next/font` |
| Database and auth | Supabase Postgres + Google sign-in |
| Photo storage | Supabase Storage → Cloudflare R2 *(Phase 3)* |
| Face matching | Python + OpenCV YuNet/SFace, runs on a laptop *(Phases 5–6)* |
| Hosting | Vercel |
| Tests | Vitest (unit) |

## Getting started (macOS)

Requires Node.js 22 or newer (`node -v`).

```bash
git clone <this repo> once-here
cd once-here
npm install
cp .env.example .env.local   # then fill in Supabase values, see below
npm run dev
```

First-time Supabase and Google setup: [docs/setup-supabase-google.md](docs/setup-supabase-google.md). Deploying: [docs/deploy.md](docs/deploy.md).

Then open:

- http://localhost:3000: landing page
- http://localhost:3000/styleguide: every design-system component in one place

To try it on your phone, connect the phone to the same Wi-Fi and open
`http://<your-mac's-local-ip>:3000` (find the IP with `ipconfig getifaddr en0`).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output files |
| `npm test` | Unit tests (Vitest) |

## Project layout

```
design/reference/     original logo and landing reference (source files, not served)
docs/                 architecture and decisions
public/brand/         logo.svg (traced from the original)
scripts/              one-off tools (logo tracing)
src/app/              routes (App Router)
src/components/paper/ scrapbook components: Polaroid, Tape, NotebookCover, Sparkle…
src/components/ui/    plain functional components: Button, form fields
src/lib/              small helpers (deterministic tilt/tape, class joining)
```

## Brand assets

`public/brand/logo.svg` was traced from `design/reference/logo-original.png`. To regenerate it:

```bash
brew install potrace
python3 scripts/trace-logo.py design/reference/logo-original.png public/brand/logo.svg
```

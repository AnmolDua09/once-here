# once here: architecture

This is the design agreed in Phase 0, updated with later decisions
(see the decision log in [PROJECT_STATUS.md](../PROJECT_STATUS.md)).

## The product in one line

A photo exchange for a graduating batch: move photos of **you** from **your friends' phones**
into your collection, always with the uploader's consent.

Core loop: **upload → identify who's in it (manual tag or face suggestion) → owner confirms →
the person gets it → they download it.**

## System overview

```
  Phone / laptop browser
     │  pages + server actions                 direct PUT to a signed upload URL
     ▼                                                    │
  Vercel: Next.js App Router (TypeScript)                ▼
     │  • DB access as the logged-in user ──────►  Object storage (private bucket)
     │    (Row Level Security enforced)           Supabase Storage → Cloudflare R2
     │  • storage adapter (server-only secrets)   signed URLs only, short lifetime
     ▼
  Supabase: Postgres + Auth (Google)
     ▲   processing_jobs table = the job queue
     │   (claimed with FOR UPDATE SKIP LOCKED)
     │
  Laptop: Python face-worker (OpenCV YuNet + SFace)
     polls when online; when offline, jobs simply wait
```

## Key design decisions

1. **No separate backend.** Next.js Server Components and Server Actions are the API.
   That means no Express, Redis or microservices: one deployable plus a database.
2. **Row Level Security (RLS) is the security boundary.** The web app queries Postgres *as the
   logged-in user*, so a bug in application code still can't return someone else's rows.
3. **"If RLS returns the row, you may see the file."** Storage is private. The server fetches
   photo rows through the user's client and signs URLs only for rows that came back. This works
   identically on Supabase Storage and R2, which is the migration path.
4. **Uploads bypass Vercel** (its functions accept bodies up to about 4.5 MB). The browser:
   1. resizes and re-encodes the photo, which drops EXIF/GPS
   2. hashes the original (duplicate detection)
   3. asks the server for signed upload URLs (the server checks the quota)
   4. uploads directly to storage
   5. calls *finalize*, which re-verifies the file on the server: real image bytes, size, no GPS
5. **Two renditions per photo:** `full` (long edge ≤ 2560 px, JPEG about q85) and `thumb`
   (about 480 px WebP). No untouched originals in v1.
6. **The job queue is a Postgres table.** If the laptop is off, jobs stay `queued` and the
   site works normally.
7. **Notifications are database rows**, read on page load with light polling. No websockets or
   email in v1.
8. **Signed URL lifetimes:** thumbnails 10 min, full images 5 min, downloads 60 s.

## Access model (open sign-up)

Anyone with a Google account can sign up. Being signed in grants **nothing** by itself.

A user can see a photo if any of these is true:

- they uploaded it, **or**
- its album's visibility is `friends` and they are connected to the owner, **or**
- they have a `photo_permissions` row (from a confirmed tag, a confirmed face match, or an
  approved request).

Strangers can find a person only by exact name or email to send a connection request. Profile
details and the tag picker are visible only to connections.

## Data model

```
auth.users 1─1 profiles ──< albums ──< photos ──< photo_tags >── profiles
profiles ──< connections >── profiles          (friend requests / friendships)
photos ──< photo_permissions >── profiles      (who besides the owner can see it)
photos ──< access_requests  >── profiles       (requester → owner)
photos ──< reports
profiles ──< notifications
profiles ──< consent_records                   (append-only audit)
profiles ──< face_enrollments                  (embeddings only, selfies deleted)
photos ──< face_matches >── profiles           (candidates awaiting owner review)
processing_jobs → photo | enrollment
```

| Phase | Tables |
|---|---|
| 2 | `profiles`, `consent_records` |
| 3 | `albums`, `photos`, `photo_tags` |
| 4 | `connections`, `photo_permissions`, `access_requests`, `notifications`, `reports` |
| 6 | `face_enrollments`, `face_matches`, `processing_jobs` |

Full column definitions, constraints, indexes and RLS policies arrive as SQL migrations in
`supabase/migrations/` in the phase that needs them.

## Face matching principles

- Voluntary enrollment with a few selfies. Only the embeddings are kept; the selfies are deleted
  once processed.
- Only albums whose owner turned on face matching are scanned.
- A photo is compared only against enrolled people **who are connected to the uploader**.
- Embeddings of faces found in photos are **never stored**; only matches against enrolled people
  are saved.
- Every match is reviewed by the uploader before anyone is notified. Nothing is shared
  automatically.
- Withdrawing consent deletes all of that person's face data.
- The app is complete without face matching: manual tagging always works.

**Similarity vs probability.** The model outputs a cosine *similarity* between two face
embeddings, for example 0.52. That is not "a 52% chance it's the same person". How likely a
match is at a given score depends on the threshold, the photo conditions and how many people are
enrolled. Phase 5 measures this on real labelled photos to choose the threshold.

## Design system

| Token | Value | Use |
|---|---|---|
| `ink` | `#001592` | logo, headings, primary buttons |
| `cobalt` | `#06269D` | links, construction lines, focus rings |
| `pencil` | `#FC6600` | accents only (star, dot, upload button) |
| `graphite` | `#292929` | body text |
| `graph` | `#C4DEF3` | grid lines, dividers |
| `paper` | `#FAFAF8` | background |

- **Fonts:** DM Sans for interface text; Caveat only for captions, notes and album titles.
- **Motifs:**
  - The camera, drafter and pencil composition appears only on the landing and login pages.
  - The four-point star marks anything new.
  - The arc with its dot is the divider and the loading indicator.
- **Imperfection:** each photo's tilt (±2.5°) and tape (about one in four) come from a hash of
  its id, so a photo always looks the same. Grids used to select or manage photos are straight.
- **Motion:** short CSS animations only, all switched off for people who ask their device for
  reduced motion.

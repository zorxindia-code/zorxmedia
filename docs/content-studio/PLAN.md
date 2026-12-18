# ZORX Content Studio: implementation plan

Branch `feature/content-studio`, from tag `backup/pre-content-studio` (main at 22e63c8).

## What exists today

- Next.js 16 App Router, static pages, deployed on Vercel. No backend, no database.
- All content is hard-coded in `src/lib/content/site.ts`: 9 sample projects, 4 services, the showreel, stickers.
- Media is folder-based under `public/media/<folder>` (`01.webp`, `01-tall.webp`, `loop.mp4`, `loop-phone.mp4`), read by `components/media/Media.tsx`.
- Project covers and galleries come from `public/projects/<slug>` when present; otherwise numbered placeholders.
- Showreel: `public/media/site/showreel` (landscape three-panel composite, 1644:960, middle third = reel) and `site/showreel-portrait` (9:16).

## Architecture

| Concern | Choice | Why |
|---|---|---|
| App | The existing Next.js app: `/admin` (studio), `/preview` (drafts), server actions | No second server to pay for or deploy |
| Data | MongoDB Atlas, official `mongodb` driver | Free M0 tier is plenty; no ORM weight |
| Files | Cloudflare R2: a private bucket (uploads, originals, drafts) and a public bucket (published web files) | Free egress; unpublished media is never publicly reachable |
| Upload | Browser to R2 directly with short-lived presigned URLs; multipart for videos over 64 MB | Vercel functions cap request bodies at 4.5 MB and should never carry video |
| Image sizes | Generated in the editor's browser (WebP, 480/960/1600/2400 px + thumbnail) before upload | No paid image-optimisation or server CPU; originals kept privately |
| Video | No server transcoding. MP4 (H.264/AAC) required for playback; the uploader checks the browser can decode it, reads size/duration, captures a poster and warns if it is not "fast start" | Transcoding cannot run in short serverless functions; Cloudflare Stream documented as the optional upgrade |
| Auth | Own session system: scrypt password hashes, random session tokens stored hashed in MongoDB, HTTP-only cookie, login rate limit | Small, auditable, no third-party identity provider required. Auth.js credentials mode adds weight without adding safety here |
| Validation | Zod on every server action | |
| Public reads | `unstable_cache` tagged reads, ISR pages, `revalidateTag` + `revalidatePath` after every publish | Public pages stay static and fast; updates appear without a deploy |
| Fallback | Without `MONGODB_URI`, or with an empty project collection, the public site renders the current hard-coded content unchanged | Nothing changes live until the CMS is configured and migrated |

## Content model

Every publishable document keeps `draft` and `published` copies. Editors change the draft; the live site reads only `published`, so the last published version stays live until the next publish. Each publish stores a snapshot in `versions` for recovery.

Collections: `users`, `sessions`, `ratelimits`, `media`, `projects`, `categories`, `bts`, `services`, `showreel`, `team`, `settings`, `versions`, `activity`, `redirects`.

## Phases

1. Foundation: data layer, auth, storage client, admin shell, login.
2. Projects: CRUD, uploader, media picker, gallery builder, draft/publish, preview, featured.
3. BTS, services, showreel, team, media library, settings.
4. Public integration, SEO, sitemap, revalidation, migration script, docs, tests.

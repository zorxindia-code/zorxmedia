# Content Studio test report

Branch `feature/content-studio`. Status: **partly tested**. Comprehensive testing, performance benchmarks and the final production build were deferred on request (low-resource mode) and are listed under *Pending* below.

## Environment used

- Local production build (`next build` + `next start`) on macOS, Chromium via Playwright 1.65.
- MongoDB 8 (`mongod` from Homebrew) on port 27018, database `zorx_cms_test`.
- Storage: the `moto` S3 emulator on port 9100 standing in for R2, plus `local-test/public-proxy.mjs` on 9101 acting as R2's public bucket URL (moto refuses unsigned reads, unlike a public R2 bucket).
- Test media made with ffmpeg: 3000×2000 JPG, 1600×2400 PNG, 1644×960 and 1080×1920 H.264 reels, a 1920×1080 clip without fast start, a 105 MB 45 Mbps film (multipart), an HEVC `.mov`.
- Scripts: `docs/content-studio/local-test/` (`e2e-1.mjs`, `e2e-2.mjs`, `e2e-refresh.mjs`, `local.env`). Create the test admin with `npm run studio -- create-admin --email admin@studio.test --name "Test Admin"` and run the scripts with `STUDIO_TEST_PASSWORD` set to its password, and `MEDIA_DIR` pointing at the test media.

No real Atlas or R2 account was used: none has been set up yet.

## Static checks

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass |
| `eslint .` (whole repo, incl. React Compiler rules) | Pass, 0 problems |
| `next build` | Pass (last run before the final docs; code unchanged since except docs) |

## Verified in the browser (Chromium)

**Sign-in and access**
- Signed-out visit to `/admin/projects` → login with `?next=`; after sign-in, back to the page asked for. ✅
- Wrong password refused with a neutral message. ✅
- Session cookie `zx_studio` is HttpOnly, SameSite=Lax. ✅
- `/preview/project/<id>` requires sign-in. ✅
- `/admin/*` responses carry `X-Robots-Tag: noindex`, `Cache-Control: private, no-store`, `X-Frame-Options: DENY`. ✅

**Uploads and media library**
- 7 files uploaded at once with per-file progress, including the 105 MB video in 16 MB parts; the stored object is byte-identical to the source. ✅
- Derived WebP sizes, thumbnails and video posters stored and checked by the server before a file is marked ready. ✅
- Fast-start and high-bitrate warnings shown. ✅
- HEVC `.mov` refused in Chromium with an "export as H.264 MP4" message (Chromium cannot decode HEVC, so size and poster cannot be read). ✅
- Search, type filter, alt-text editing. ✅

**A complete project, draft to live**
- New project, autosaved details, generated slug, services and categories. ✅
- Draft address returns 404 publicly. ✅
- Cover, main video (multipart file), highlight, a two-image layout and a vertical reel layout, a BTS photo. ✅
- Publish disabled until client approval and usage rights are ticked. ✅
- Private preview renders the draft. ✅
- Publish → Work page lists it on the first visit; project page shows client, story, 6 studio images and 2 videos from the public bucket; library alt text reaches the page. ✅
- Title, canonical, OG image from the cover, indexable, `CreativeWork` JSON-LD. ✅
- Sitemap includes the project and excludes the sample placeholders. ✅
- Edit after publishing stays off the live page; editor shows "Unpublished changes". ✅
- Changing the address and republishing: the old address answers 308 to the new one. ✅
- Unpublish and republish both show on the very first public visit (no stale page). ✅
- Public pages contain no private-bucket or signed links; the public bucket holds only web copies (no photo originals). ✅

**Migration and CLI**
- `npm run studio -- migrate` run twice: indexes, 11 categories, 9 samples imported once, then "already there". ✅
- `create-admin` creates an admin; a short password is refused. ✅
- `cors` writes the CORS rule (checked with a preflight request). ✅

## Bugs found and fixed during testing

1. Thumbnail and poster keys were recorded without the file extension, so every upload failed its final check. Fixed in `src/lib/cms/media.ts`.
2. The multipart part list only decoded `&quot;`; stores that escape quotes as `&#34;` failed the ETag cross-check. Now all XML entities are decoded (`src/lib/cms/storage.ts`).
3. React Compiler lint errors (refs read during render in the reorder hook, state set inside effects) fixed by reworking `useSortable` and the affected components.

## Pending (deferred, run when back)

Run in this order. Each needs the local services from `local-test/local.env` (mongod, moto, the public proxy) and one production build.

1. **Studio part 3** (not yet scripted): BTS story create/publish and `/bts` page; reusing a project's BTS files; service page media + reset; showreel wrong-shape refusal, publish, homepage plays the new reels, version restore, reset; featured projects order on the homepage; team add/hide/reorder on About; categories add/rename/remove-blocked; people add/deactivate/reset password; editor role without publish permission (publish buttons hidden, server actions refuse); login rate limit (7th wrong attempt for one email blocked); logout ends the session; cancel and retry of an upload; replace-everywhere; delete blocked while referenced; storage clean-up.
2. **Mobile and tablet admin**: 390×844 and 820×1180 screenshots of the sidebar drawer, projects list, editor and media library.
3. **Firefox and WebKit**: rerun `e2e-1` and `e2e-2` (WebP encoding falls back to JPEG in Safari; HEVC `.mov` should upload as "not web-ready" there).
4. **Public animation regression**: `npm test` (existing Playwright suite: hero, showreel, transitions, responsive) with the database connected **and** without it.
5. **Performance before/after**: build tag `backup/pre-content-studio` in a worktree and this branch, `npm run measure` against each.
6. **Build without any CMS variables** (as on Vercel today) and check the public site is unchanged.
7. **Against real Atlas + R2** once accounts exist: CORS, custom-domain delivery, Range requests and caching headers on `media.zorxmedia.com`.

## Known limitations

- No server-side video transcoding: publishable videos must be H.264 MP4 (see `STORAGE_AND_COSTS.md` for Cloudflare Stream).
- The homepage landscape showreel is one composite video; the three panels cannot be set separately.
- Videos are limited to 5 GB.
- Restoring an old version can point at a file deleted since; the editor then shows "Missing file" in that slot.
- Pages are refreshed site-wide after each publish (simple and safe for a site this size).

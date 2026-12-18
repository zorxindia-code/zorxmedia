# Content Studio setup

For the person connecting the studio to its database and file storage. About 30 minutes.

Until the steps below are done, the public website keeps showing its built-in content and `/admin` shows a setup screen. Nothing on the live site changes by deploying this code alone.

## 1. MongoDB Atlas (database)

1. Create a free account at mongodb.com/atlas and a **M0 (free)** cluster. Pick the region closest to the Vercel functions (Vercel → Project → Settings → Functions → Region).
2. **Database Access** → add a database user with a long generated password and the role "Read and write to any database".
3. **Network Access** → add `0.0.0.0/0`. Vercel functions have no fixed IP address; the user password protects the database.
4. **Connect → Drivers** → copy the connection string and put the password into it. This is `MONGODB_URI`.

## 2. Cloudflare R2 (photos and videos)

1. Cloudflare dashboard → **R2** → enable R2 (the free allowance needs a payment method on file; nothing is charged inside the free tier).
2. Create two buckets:
   - `zorx-media-private`: leave **public access off**. Every upload goes here first.
   - `zorx-media-public`: Settings → **Custom Domains** → connect `media.zorxmedia.com` (recommended), or turn on the **r2.dev** URL for testing only (it is rate-limited).
3. **R2 → Manage API tokens → Create API token**: permission "Object Read & Write", limited to the two buckets. Copy the **Access Key ID** and **Secret Access Key**. The **Account ID** is shown on the R2 overview page.

## 3. Environment variables

Add these in Vercel → Project → Settings → Environment Variables (Production and Preview). For local work put them in `.env.local`. `.env.example` lists them all.

| Name | Value |
|---|---|
| `MONGODB_URI` | the Atlas connection string |
| `MONGODB_DB` | `zorx_cms` |
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | the R2 API token |
| `R2_PRIVATE_BUCKET` | `zorx-media-private` |
| `R2_PUBLIC_BUCKET` | `zorx-media-public` |
| `R2_PUBLIC_URL` | `https://media.zorxmedia.com` (no trailing slash) |

Never commit these values. `.env*` files are git-ignored, except `.env.example`.

## 4. One-time commands

Run from the project folder, with the variables in `.env.local` (the script reads it):

```bash
npm install
npm run studio -- migrate            # indexes, categories, imports the 9 sample projects as placeholders
npm run studio -- create-admin --email you@zorxmedia.com --name "Your Name"   # asks for a password
npm run studio -- cors https://www.zorxmedia.com https://zorxmedia.com      # lets browsers upload to R2
```

All three are safe to run again. `migrate` never overwrites content made in the studio.

**About `migrate`:** the sample projects (Street Motion, Open Water…) come in marked as **Sample**. They keep their current pictures, stay out of search results and the sitemap, and can be edited or archived like any project. No client names or approvals are invented.

## 5. Deploy and sign in

Deploy as usual. Then open `https://www.zorxmedia.com/admin` and sign in. Add other people under **Settings → People**; there is no public sign-up.

## 6. Optional upkeep

- `npm run studio -- cleanup` removes uploads that were started and never finished, and takes files no live page uses out of the public bucket. Administrators can do the same from **Media library → Clean up storage**.
- For a weekly run without a computer, add a Vercel Cron job that calls a protected route (not included; ask a developer).

## Local development

```bash
cp .env.example .env.local   # fill in values, or point at local services
npm run dev                  # http://localhost:3000/admin
```

To test without cloud accounts, `docs/content-studio/local-test/` has the setup used during development: a local `mongod`, the `moto` S3 emulator, and a small proxy that acts as R2's public URL. See `TEST_REPORT.md`.

## Security notes

- Passwords: scrypt hashes, at least 12 characters. Sessions: random tokens stored hashed, HTTP-only `SameSite=Lax` cookie, 12 hours idle / 7 days at most, ended on password change or deactivation.
- Sign-in is rate-limited per IP address and per email.
- Every server action checks the session and the role again on the server. Editors publish only if an administrator allows it.
- `/admin` and `/preview` send `noindex`, `no-store` and `X-Frame-Options: DENY`, and are disallowed in `robots.txt`.
- Storage keys stay on the server. Browsers only ever get short-lived signed URLs (uploads and library views: 1 hour; draft previews: up to 4 hours).

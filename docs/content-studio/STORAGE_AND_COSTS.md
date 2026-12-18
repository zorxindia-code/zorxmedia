# Storage, video delivery and monthly costs

Prices were checked in December 2026 from each provider's pricing page. Confirm them before signing up; nothing has been purchased or activated.

## How files are stored

| Step | Where | Who can read it |
|---|---|---|
| Upload | Straight from the editor's browser to the **private** R2 bucket, with signed URLs that expire after an hour. Videos over 64 MB go up in 16 MB parts that resume after a dropped connection. Nothing passes through Vercel. | Signed-in studio users only, through short-lived links |
| Photos | The browser makes WebP copies at 480, 960, 1600 and 2400 px plus a thumbnail before uploading (JPEG where the browser cannot write WebP). The original is kept privately. | |
| Videos | Stored as uploaded. The browser checks it can play the file, reads size and length, captures a poster frame and warns about missing "fast start" or a very high bitrate. Only H.264 MP4 can be published. | |
| Publish | The web copies a page uses are copied server-side into the **public** bucket, with a one-year cache header. | Everyone, via `R2_PUBLIC_URL` |
| Unpublish / replace | Public copies no live page uses are removed (originals stay private). | |

MongoDB only holds text and file records (a few KB per item), never the files.

**Limits:** photos up to 60 MB, videos up to 5 GB (the most R2 can copy in one step). R2 serves HTTP Range requests, so videos start playing and seek without downloading everything.

## Cloudflare R2

| | Free each month | Then |
|---|---|---|
| Storage | 10 GB | $0.015 per GB-month until 31 Dec 2026, **$0.0185 from 1 Jan 2027** |
| Writes (Class A: uploads, copies, lists) | 1 million | $4.50 per million |
| Reads (Class B) | 10 million | $0.36 per million |
| Downloads to visitors (egress) | Unlimited | **Free** |

Published files are stored twice (private original + public web copy), so count published media twice when estimating.

## Other services

| Service | Plan | Monthly | Notes |
|---|---|---|---|
| MongoDB Atlas | M0 | **$0** | 512 MB is enough for tens of thousands of projects and files. Flex ($8–30) only if the free tier is outgrown. |
| Vercel | Pro | $20 per member | Already needed: the Hobby plan is for non-commercial sites only. The studio adds no build minutes, since content changes do not redeploy. |
| Cloudflare custom domain for media | | $0 | `media.zorxmedia.com` on Cloudflare DNS. |

## Estimates (R2, from January 2027 prices)

| Scenario | What is stored | Billable storage | R2 per month |
|---|---|---|---|
| Starting out | 20 projects, ~400 photos, 25 short films (≈ 15 GB with web copies) | 5 GB | **≈ $0.10** |
| Busy year | 60 projects, BTS and service media (≈ 80 GB) | 70 GB | **≈ $1.30** |
| Large archive | Full-length masters kept for safekeeping (≈ 500 GB) | 490 GB | **≈ $9.10** |

Requests stay inside the free tier for a site of this size: even 200,000 page views a month at ~25 files each is 5 million reads, half the free allowance. Visitor bandwidth is free whatever the traffic.

**Expected total on top of the current Vercel plan: about $0–2 a month.**

## Optional: Cloudflare Stream (adaptive video)

Not built in. The studio publishes plain MP4 files, which works well for showreels and project films at 1080p. Consider Stream if many long films are added or visitors on slow mobile connections are important. It transcodes any upload (including MOV and HEVC) and adapts quality to each connection.

| | Price |
|---|---|
| Storage | $5 per 1,000 minutes stored, per month |
| Delivery | $1 per 1,000 minutes watched |

Example: 60 minutes of films and 10,000 minutes watched a month costs about **$0.30 + $10 = $10.30 a month**.

Adding it would mean a Stream upload path in the media library and a Stream player in place of `<video>` on project pages. About 2–3 days of work.

Transcoding inside Vercel functions is not an option: they are short-lived and size-limited, and video encoding needs minutes of CPU per file.

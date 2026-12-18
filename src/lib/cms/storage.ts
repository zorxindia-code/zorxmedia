import "server-only";
import { AwsClient } from "aws4fetch";
import { NotConfiguredError } from "./db";
import { env, storageConfigured } from "./env";

/**
 * Cloudflare R2 through its S3 API, signed with aws4fetch. Files never pass through
 * this server: the browser uploads with short-lived signed URLs, and publishing copies
 * objects from the private bucket to the public one inside R2.
 */
let client: AwsClient | null = null;
function aws() {
  if (!storageConfigured()) throw new NotConfiguredError("Cloudflare R2 storage (R2_* variables)");
  client ??= new AwsClient({ accessKeyId: env.r2.accessKeyId!, secretAccessKey: env.r2.secretAccessKey!, service: "s3", region: "auto" });
  return client;
}

const endpoint = () => env.r2.endpoint ?? `https://${env.r2.accountId}.r2.cloudflarestorage.com`;
const enc = (key: string) => key.split("/").map(encodeURIComponent).join("/");
const objectUrl = (bucket: string, key: string) => new URL(`${endpoint()}/${bucket}/${enc(key)}`);
export const buckets = () => ({ private: env.r2.privateBucket!, public: env.r2.publicBucket! });

async function presign(method: "GET" | "PUT", url: URL, seconds: number) {
  url.searchParams.set("X-Amz-Expires", String(seconds));
  const signed = await aws().sign(url.toString(), { method, aws: { signQuery: true } });
  return signed.url;
}

async function call(method: string, url: URL, init: { headers?: Record<string, string>; body?: string } = {}) {
  const res = await aws().fetch(url.toString(), { method, headers: init.headers, body: init.body });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Storage ${method} ${url.pathname} failed: ${res.status} ${text.slice(0, 300)}`);
  }
  return res;
}

/** A signed URL the browser can PUT one file to, valid for `seconds`. */
export const signPut = (key: string, seconds = 3600) => presign("PUT", objectUrl(buckets().private, key), seconds);

/** A signed URL to view a private file in the studio. */
export const signGet = (key: string, seconds = 3600) => presign("GET", objectUrl(buckets().private, key), seconds);

export const publicUrl = (key: string) => `${env.r2.publicUrl}/${enc(key)}`;

export async function head(bucket: string, key: string): Promise<{ size: number; type: string } | null> {
  const res = await aws().fetch(objectUrl(bucket, key).toString(), { method: "HEAD" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Storage HEAD failed: ${res.status}`);
  return { size: Number(res.headers.get("content-length") ?? 0), type: res.headers.get("content-type") ?? "" };
}

export async function remove(bucket: string, key: string) {
  const res = await aws().fetch(objectUrl(bucket, key).toString(), { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`Storage DELETE failed: ${res.status}`);
}

/** Server-side copy inside R2, private bucket to public bucket. No bytes pass through Vercel. */
export async function copyToPublic(key: string, contentType: string) {
  const b = buckets();
  await call("PUT", objectUrl(b.public, key), {
    headers: {
      "x-amz-copy-source": `/${b.private}/${enc(key)}`,
      "x-amz-metadata-directive": "REPLACE",
      "content-type": contentType,
      // Keys are unique per upload and never rewritten, so they can be cached for a year.
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}

// ---- multipart, for large videos ----

/** XML text may escape characters by name or by number (R2 and other S3 stores differ). */
const unxml = (s: string) =>
  s.replace(/&(quot|apos|lt|gt|amp|#\d+|#x[\da-f]+);/gi, (_, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ({ quot: '"', apos: "'", lt: "<", gt: ">", amp: "&" } as Record<string, string>)[e.toLowerCase()]!,
  );
const tag = (xml: string, name: string) => {
  const v = xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1];
  return v === undefined ? undefined : unxml(v);
};

export async function createMultipart(key: string, contentType: string) {
  const url = objectUrl(buckets().private, key);
  url.searchParams.set("uploads", "");
  const xml = await (await call("POST", url, { headers: { "content-type": contentType } })).text();
  const id = tag(xml, "UploadId");
  if (!id) throw new Error("Storage did not return an upload id.");
  return id;
}

export async function signPart(key: string, uploadId: string, part: number, seconds = 3600) {
  const url = objectUrl(buckets().private, key);
  url.searchParams.set("partNumber", String(part));
  url.searchParams.set("uploadId", uploadId);
  return presign("PUT", url, seconds);
}

/** Parts already stored, so an interrupted upload can resume where it stopped. */
export async function listParts(key: string, uploadId: string) {
  const parts: { part: number; etag: string; size: number }[] = [];
  let marker = "0";
  for (;;) {
    const url = objectUrl(buckets().private, key);
    url.searchParams.set("uploadId", uploadId);
    url.searchParams.set("part-number-marker", marker);
    const xml = await (await call("GET", url)).text();
    for (const m of xml.matchAll(/<Part>([\s\S]*?)<\/Part>/g)) {
      const p = m[1]!;
      parts.push({ part: Number(tag(p, "PartNumber")), etag: tag(p, "ETag") ?? "", size: Number(tag(p, "Size")) });
    }
    if (tag(xml, "IsTruncated") !== "true") return parts;
    marker = tag(xml, "NextPartNumberMarker") ?? String(parts.at(-1)?.part ?? 0);
  }
}

export async function completeMultipart(key: string, uploadId: string, parts: { part: number; etag: string }[]) {
  const url = objectUrl(buckets().private, key);
  url.searchParams.set("uploadId", uploadId);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const body = `<CompleteMultipartUpload>${[...parts]
    .sort((a, b) => a.part - b.part)
    .map((p) => `<Part><PartNumber>${p.part}</PartNumber><ETag>${esc(p.etag)}</ETag></Part>`)
    .join("")}</CompleteMultipartUpload>`;
  const xml = await (await call("POST", url, { headers: { "content-type": "application/xml" }, body })).text();
  if (/<Error>/.test(xml)) throw new Error(`Storage could not join the upload: ${tag(xml, "Message") ?? "unknown error"}`);
}

export async function abortMultipart(key: string, uploadId: string) {
  const url = objectUrl(buckets().private, key);
  url.searchParams.set("uploadId", uploadId);
  const res = await aws().fetch(url.toString(), { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`Storage abort failed: ${res.status}`);
}

/** Lets the studio's pages upload straight to the private bucket. Run once at setup. */
export async function configureCors(origins: string[]) {
  const rule = (o: string) =>
    `<CORSRule><AllowedOrigin>${o}</AllowedOrigin><AllowedMethod>PUT</AllowedMethod><AllowedMethod>GET</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule>`;
  const body = `<CORSConfiguration>${origins.map(rule).join("")}</CORSConfiguration>`;
  const url = new URL(`${endpoint()}/${buckets().private}`);
  url.searchParams.set("cors", "");
  await call("PUT", url, { headers: { "content-type": "application/xml" }, body });
}

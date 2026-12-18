import "server-only";

/**
 * Everything the Content Studio needs from the environment. Nothing here is ever
 * sent to the browser: only server modules import this file.
 */
const v = (name: string) => process.env[name]?.trim() || undefined;

export const env = {
  mongoUri: v("MONGODB_URI"),
  mongoDb: v("MONGODB_DB") ?? "zorx_cms",
  r2: {
    accountId: v("R2_ACCOUNT_ID"),
    accessKeyId: v("R2_ACCESS_KEY_ID"),
    secretAccessKey: v("R2_SECRET_ACCESS_KEY"),
    privateBucket: v("R2_PRIVATE_BUCKET"),
    publicBucket: v("R2_PUBLIC_BUCKET"),
    /** Public base URL of the public bucket, e.g. https://media.zorxmedia.com (no trailing slash). */
    publicUrl: v("R2_PUBLIC_URL")?.replace(/\/+$/, ""),
    /** Only for local testing against an S3-compatible emulator. Leave unset for R2. */
    endpoint: v("R2_ENDPOINT")?.replace(/\/+$/, ""),
  },
  /** Session cookies are marked Secure everywhere except plain-HTTP local development. */
  secureCookies: process.env.NODE_ENV === "production" && v("STUDIO_INSECURE_COOKIES") !== "1",
};

export const dbConfigured = () => Boolean(env.mongoUri);
export const storageConfigured = () => {
  const r = env.r2;
  return Boolean((r.accountId || r.endpoint) && r.accessKeyId && r.secretAccessKey && r.privateBucket && r.publicBucket && r.publicUrl);
};

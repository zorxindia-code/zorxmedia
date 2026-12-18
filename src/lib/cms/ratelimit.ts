import "server-only";
import { collections } from "./db";

/**
 * Fixed-window counter in MongoDB, so it holds across serverless instances.
 * Returns true while the key is still under its limit.
 */
export async function hit(key: string, limit: number, windowMs: number) {
  const col = await collections.ratelimits();
  const now = new Date();
  const doc = await col.findOneAndUpdate(
    { _id: key, resetAt: { $gt: now } },
    { $inc: { count: 1 } },
    { returnDocument: "after" },
  );
  if (doc) return doc.count <= limit;
  // The window has expired or never existed: start a new one.
  await col.updateOne({ _id: key }, { $set: { count: 1, resetAt: new Date(now.getTime() + windowMs) } }, { upsert: true });
  return true;
}

export async function clear(key: string) {
  await (await collections.ratelimits()).deleteOne({ _id: key });
}

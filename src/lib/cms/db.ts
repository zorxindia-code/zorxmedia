import "server-only";
import { MongoClient, type Collection, type Db, type Document } from "mongodb";
import { env } from "./env";
import type {
  ActivityDoc,
  BtsDoc,
  CategoryDoc,
  MediaDoc,
  ProjectDoc,
  RateLimitDoc,
  RedirectDoc,
  ServiceDoc,
  SessionDoc,
  SettingsDoc,
  ShowreelDoc,
  TeamDoc,
  UserDoc,
  VersionDoc,
} from "./types";

type Cache = { client?: MongoClient; ready?: Promise<Db> };
const g = globalThis as typeof globalThis & { __zxMongo?: Cache };
const cache: Cache = (g.__zxMongo ??= {});

export class NotConfiguredError extends Error {
  constructor(what: string) {
    super(`${what} is not configured. See CONTENT_STUDIO_SETUP.md.`);
    this.name = "NotConfiguredError";
  }
}

async function connect(): Promise<Db> {
  if (!env.mongoUri) throw new NotConfiguredError("MongoDB (MONGODB_URI)");
  // Serverless functions are short-lived: a small pool, reused across warm invocations.
  cache.client ??= new MongoClient(env.mongoUri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000, appName: "zorx-content-studio" });
  await cache.client.connect();
  const db = cache.client.db(env.mongoDb);
  await ensureIndexes(db);
  return db;
}

export function db(): Promise<Db> {
  cache.ready ??= connect().catch((e) => {
    cache.ready = undefined;
    throw e;
  });
  return cache.ready;
}

const col = <T extends Document>(name: string) => async (): Promise<Collection<T>> => (await db()).collection<T>(name);

export const collections = {
  users: col<UserDoc>("users"),
  sessions: col<SessionDoc>("sessions"),
  ratelimits: col<RateLimitDoc>("ratelimits"),
  media: col<MediaDoc>("media"),
  projects: col<ProjectDoc>("projects"),
  categories: col<CategoryDoc>("categories"),
  bts: col<BtsDoc>("bts"),
  services: col<ServiceDoc>("services"),
  showreel: col<ShowreelDoc>("showreel"),
  team: col<TeamDoc>("team"),
  settings: col<SettingsDoc>("settings"),
  versions: col<VersionDoc>("versions"),
  activity: col<ActivityDoc>("activity"),
  redirects: col<RedirectDoc>("redirects"),
};

/** Idempotent: safe on every cold start and from the migration script. */
export async function ensureIndexes(d: Db) {
  await Promise.all([
    d.collection("users").createIndex({ email: 1 }, { unique: true }),
    d.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    d.collection("sessions").createIndex({ userId: 1 }),
    d.collection("ratelimits").createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 }),
    d.collection("media").createIndex({ status: 1, createdAt: -1 }),
    d.collection("media").createIndex({ folder: 1 }),
    d.collection("media").createIndex({ filename: "text", alt: "text", caption: "text" }),
    d.collection("projects").createIndex({ slug: 1 }, { unique: true }),
    d.collection("projects").createIndex({ publishedSlug: 1 }, { unique: true, partialFilterExpression: { publishedSlug: { $type: "string" } } }),
    d.collection("projects").createIndex({ status: 1, order: 1 }),
    d.collection("categories").createIndex({ slug: 1 }, { unique: true }),
    d.collection("bts").createIndex({ status: 1, order: 1 }),
    d.collection("team").createIndex({ order: 1 }),
    d.collection("versions").createIndex({ entity: 1, entityId: 1, at: -1 }),
    d.collection("activity").createIndex({ at: -1 }),
  ]);
}

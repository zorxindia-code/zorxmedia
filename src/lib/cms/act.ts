import "server-only";
import { ZodError } from "zod";
import { AuthError } from "./auth";
import { NotConfiguredError } from "./db";
import { UploadError } from "./media";
import { ContentError } from "./repo/projects";

export type Result<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

/**
 * Runs a studio action and turns expected failures into a message for the editor.
 * Anything unexpected is logged on the server and reported without internal detail.
 */
export async function act<T extends object = object>(fn: () => Promise<T | void>): Promise<Result<T>> {
  try {
    const out = await fn();
    return { ok: true, ...(out ?? ({} as T)) };
  } catch (e) {
    if (e instanceof ContentError || e instanceof UploadError || e instanceof AuthError || e instanceof NotConfiguredError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? "Some details were not valid." };
    console.error("[content-studio]", e);
    return { ok: false, error: "Something went wrong on the server. Nothing was changed. Try again in a moment." };
  }
}

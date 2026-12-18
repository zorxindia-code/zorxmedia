"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SaveResult = { ok: true; rev: number; savedAt: string } | { ok: false; error: string };
export type SaveStatus = "saved" | "dirty" | "saving" | "error";

/**
 * Editing state for one draft. Changes save themselves a moment after typing stops;
 * the live site is never touched until Publish. If a save fails, the unsaved work is
 * kept in this browser and offered back next time.
 */
export function useDraft<T>(key: string, initial: T, initialRev: number, updatedAt: string, save: (value: T, rev: number) => Promise<SaveResult>) {
  const [value, setValueState] = useState(initial);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [backup, setBackup] = useState<{ value: T; at: string } | null>(null);
  const rev = useRef(initialRev);
  const latest = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef<Promise<boolean> | null>(null);
  const blocked = useRef(false);
  const storeKey = `zs-draft:${key}`;

  // Offer work a failed save left behind, if it is newer than what the server has.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storeKey);
      if (!raw) return;
      const b = JSON.parse(raw) as { value: T; at: string };
      // localStorage exists only in the browser, so this can only be read after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (new Date(b.at) > new Date(updatedAt)) setBackup(b);
      else localStorage.removeItem(storeKey);
    } catch {
      /* ignore unreadable backups */
    }
  }, [storeKey, updatedAt]);

  const run = useCallback(async (): Promise<boolean> => {
    if (blocked.current) return false;
    if (inflight.current) await inflight.current;
    const snapshot = latest.current;
    setStatus("saving");
    const p = save(snapshot, rev.current).then((r) => {
      if (r.ok) {
        rev.current = r.rev;
        setSavedAt(r.savedAt);
        setError(null);
        localStorage.removeItem(storeKey);
        // Further edits during the save keep the page dirty.
        setStatus(latest.current === snapshot ? "saved" : "dirty");
        return true;
      }
      setError(r.error);
      setStatus("error");
      localStorage.setItem(storeKey, JSON.stringify({ value: latest.current, at: new Date().toISOString() }));
      if (/someone else saved/i.test(r.error)) blocked.current = true;
      return false;
    });
    inflight.current = p;
    const ok = await p;
    inflight.current = null;
    return ok;
  }, [save, storeKey]);

  const setValue = useCallback(
    (next: T | ((v: T) => T)) => {
      const v = typeof next === "function" ? (next as (v: T) => T)(latest.current) : next;
      latest.current = v;
      setValueState(v);
      setStatus("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void run(), 1200);
    },
    [run],
  );

  /** Saves now, e.g. before preview or publish. Resolves false if it could not. */
  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (inflight.current) await inflight.current;
    if (status === "saved" && latest.current === value) return !blocked.current;
    return run();
  }, [run, status, value]);

  useEffect(() => {
    if (status === "saved") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  return {
    value,
    setValue,
    status,
    error,
    savedAt,
    rev: () => rev.current,
    flush,
    backup,
    restoreBackup: () => {
      if (backup) setValue(backup.value);
      setBackup(null);
    },
    dropBackup: () => {
      localStorage.removeItem(storeKey);
      setBackup(null);
    },
  };
}

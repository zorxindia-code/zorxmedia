"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MediaItem } from "@/lib/cms/items";
import { Button, fmtBytes, Icon } from "./ui";
import { UploadJob, type JobView } from "./upload";

/**
 * Drop zone and upload queue. Files go up two at a time; each can be cancelled or
 * retried. `onDone` receives every file that finished.
 */
export function Uploader({ folder = null, accept = "image/jpeg,image/png,image/webp,video/mp4,video/quicktime,.mov", onDone, compact }: { folder?: string | null; accept?: string; onDone?: (item: MediaItem) => void; compact?: boolean }) {
  const [views, setViews] = useState<JobView[]>([]);
  const jobs = useRef(new Map<string, UploadJob>());
  const queue = useRef<UploadJob[]>([]);
  const running = useRef(0);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const update = useCallback((v: JobView) => setViews((list) => list.map((x) => (x.key === v.key ? v : x))), []);

  const pump = useCallback(function pumpQueue() {
    while (running.current < 2 && queue.current.length) {
      const job = queue.current.shift()!;
      running.current++;
      job.run().then((item) => {
        running.current--;
        if (item) done.current?.(item);
        pumpQueue();
      });
    }
  }, []);

  const add = (files: FileList | File[]) => {
    const list = [...files].map((f) => new UploadJob(f, folder, update));
    list.forEach((j) => jobs.current.set(j.view.key, j));
    setViews((v) => [...v, ...list.map((j) => j.view)]);
    queue.current.push(...list);
    pump();
  };

  // A page with uploads still running should not be left by accident.
  const busy = views.some((v) => ["waiting", "preparing", "uploading", "finishing"].includes(v.state));
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  const retry = (key: string) => {
    const job = jobs.current.get(key);
    if (!job) return;
    queue.current.push(job);
    pump();
  };

  return (
    <div>
      <div
        className="zs-drop"
        data-over={over || undefined}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (e.dataTransfer.files.length) add(e.dataTransfer.files);
        }}
      >
        <Icon name="upload" className="h-6 w-6" />
        <strong>{compact ? "Drop files here" : "Drop photos and videos here"}</strong>
        <span className="zs-muted zs-small">JPG, PNG or WebP up to 60 MB · MP4 (H.264) or MOV up to 5 GB</span>
        <Button small tone="dark" onClick={() => input.current?.click()}>
          Choose files
        </Button>
        <input ref={input} type="file" multiple accept={accept} hidden onChange={(e) => (e.target.files && add(e.target.files), (e.target.value = ""))} />
      </div>
      {views.length > 0 && (
        <div className="zs-queue" aria-live="polite">
          {views.map((v) => (
            <div key={v.key} className="zs-job">
              <span className="zs-job__thumb" style={v.preview ? { backgroundImage: `url(${v.preview})` } : undefined} />
              <div style={{ minWidth: 0 }}>
                <div className="zs-job__name">{v.name}</div>
                <div className={`zs-job__state ${v.state === "error" ? "is-error" : ""}`}>
                  {v.state === "waiting" && "Waiting"}
                  {v.state === "preparing" && "Preparing web sizes…"}
                  {v.state === "uploading" && `Uploading ${Math.round(v.progress * 100)}% of ${fmtBytes(v.size)}`}
                  {v.state === "finishing" && "Checking with storage…"}
                  {v.state === "done" && "Uploaded"}
                  {v.state === "cancelled" && "Cancelled"}
                  {v.state === "error" && v.error}
                </div>
                {v.warnings.map((w) => (
                  <div key={w} className="zs-job__state" style={{ color: "var(--zs-amber)" }}>
                    {w}
                  </div>
                ))}
                {(v.state === "uploading" || v.state === "finishing") && (
                  <div className="zs-bar">
                    <i style={{ width: `${v.progress * 100}%` }} />
                  </div>
                )}
              </div>
              <div className="zs-actions">
                {(v.state === "error" || v.state === "cancelled") && (
                  <Button small onClick={() => retry(v.key)}>
                    Retry
                  </Button>
                )}
                {["waiting", "preparing", "uploading"].includes(v.state) && (
                  <Button small tone="ghost" onClick={() => jobs.current.get(v.key)?.cancel()}>
                    Cancel
                  </Button>
                )}
                {["done", "cancelled", "error"].includes(v.state) && (
                  <Button small tone="ghost" icon="x" aria-label="Remove from list" onClick={() => setViews((list) => list.filter((x) => x.key !== v.key))} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

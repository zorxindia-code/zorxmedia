"use client";

import { createContext, use, useCallback, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

// ---------------------------------------------------------------- icons

const paths = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  grid: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  camera: "M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  layers: "m12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5",
  film: "M4 4h16v16H4zM8 4v16M16 4v16M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4",
  image: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-.01",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  cog: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  logout: "M9 21H4V3h5M16 17l5-5-5-5M21 12H9",
  drag: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6 6 18",
  up: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M19 12l-7 7-7-7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  upload: "M12 16V4M6 10l6-6 6 6M4 20h16",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  menu: "M4 6h16M4 12h16M4 18h16",
  check: "m5 12 5 5L20 7",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3",
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "drag" || name === "more" ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

// ---------------------------------------------------------------- basics

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "dark" | "danger" | "danger-solid" | "ghost"; small?: boolean; busy?: boolean; icon?: IconName };
export function Button({ tone, small, busy, icon, className = "", children, disabled, type = "button", ...rest }: BtnProps) {
  const t = tone === "danger-solid" ? "is-danger is-solid" : tone ? `is-${tone}` : "";
  return (
    <button type={type} className={`zs-btn ${t} ${small ? "is-small" : ""} ${className}`} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy ? <span className="zs-spin" aria-hidden /> : icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="zs-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span className="zs-savebar" role="status">
      <span className="zs-spin" aria-hidden /> {label}
    </span>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="zs-empty">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function StatusBadge({ status, changed, placeholder }: { status: "draft" | "published" | "archived"; changed?: boolean; placeholder?: boolean }) {
  return (
    <span className="zs-chips">
      {status === "published" ? <span className="zs-badge is-live">Live</span> : status === "archived" ? <span className="zs-badge">Archived</span> : <span className="zs-badge is-blue">Draft</span>}
      {changed && <span className="zs-badge is-changed">Unpublished changes</span>}
      {placeholder && <span className="zs-badge is-plain">Sample</span>}
    </span>
  );
}

// ---------------------------------------------------------------- dialog

export function Dialog({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`zs-dialog ${wide ? "is-wide" : ""}`} aria-labelledby={id} onClose={onClose} onCancel={(e) => (e.preventDefault(), onClose())}>
      {open && (
        <>
          <div className="zs-dialog__head">
            <h2 id={id}>{title}</h2>
            <Button tone="ghost" small icon="x" aria-label="Close" onClick={onClose} />
          </div>
          <div className="zs-dialog__body">{children}</div>
          {footer && <div className="zs-dialog__foot">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

// ---------------------------------------------------------------- toasts and confirmations

type Toast = { id: number; text: string; tone: "ok" | "error" | "info" };
type Ask = { title: string; body?: ReactNode; confirm: string; danger?: boolean; resolve: (ok: boolean) => void };
const UiContext = createContext<{ toast: (text: string, tone?: Toast["tone"]) => void; confirm: (o: Omit<Ask, "resolve">) => Promise<boolean> }>({
  toast: () => {},
  confirm: async () => false,
});
export const useUi = () => use(UiContext);

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ask, setAsk] = useState<Ask | null>(null);
  const next = useRef(1);
  const toast = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = next.current++;
    setToasts((t) => [...t.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 9000 : 4000);
  }, []);
  const confirm = useCallback((o: Omit<Ask, "resolve">) => new Promise<boolean>((resolve) => setAsk({ ...o, resolve })), []);
  const answer = (ok: boolean) => {
    ask?.resolve(ok);
    setAsk(null);
  };
  return (
    <UiContext value={{ toast, confirm }}>
      {children}
      <div className="zs-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`zs-toast is-${t.tone}`}>
            <span>{t.text}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              ✕
            </button>
          </div>
        ))}
      </div>
      <Dialog
        open={Boolean(ask)}
        onClose={() => answer(false)}
        title={ask?.title ?? ""}
        footer={
          <>
            <Button onClick={() => answer(false)}>Cancel</Button>
            <Button tone={ask?.danger ? "danger-solid" : "primary"} onClick={() => answer(true)} autoFocus>
              {ask?.confirm}
            </Button>
          </>
        }
      >
        {ask?.body}
      </Dialog>
    </UiContext>
  );
}

// ---------------------------------------------------------------- dropdown menu

export function Menu({ label = "More actions", children }: { label?: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="zs-menu">
      <Button small tone="ghost" icon="more" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} />
      {open && (
        <div className="zs-menu__list" role="menu">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export const fmtBytes = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export const fmtTime = (s: number | null) => (s == null ? "" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);
export const fmtDate = (iso: string | Date | null | undefined) =>
  iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "";

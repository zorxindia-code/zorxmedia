import { TransitionLink } from "@/providers/TransitionProvider";

export default function NotFound() {
  return (
    <main className="zx-wrap flex min-h-svh flex-col items-start justify-center gap-8 pt-32">
      <h1 className="zx-display text-[length:var(--text-d2)]">Page not found</h1>
      <TransitionLink href="/" className="zx-button">
        Go to the start page
      </TransitionLink>
    </main>
  );
}

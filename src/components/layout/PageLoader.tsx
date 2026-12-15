/** The bird from the official logo, traced to its artwork coordinates, in a turning ring. Shown by the transition engine when a page is slow. */
export function PageLoader() {
  return (
    <div data-page-loader className="zx-wait" role="status" aria-label="Loading page" aria-hidden>
      <svg viewBox="0 0 80 80" fill="none" aria-hidden>
        <circle cx="40" cy="40" r="36" className="zx-wait__track" />
        <circle cx="40" cy="40" r="36" pathLength="100" className="zx-wait__ring" />
        <svg x="20" y="28" width="40" height="22" viewBox="740 180 454 230">
          <path d="M772.6 213.6C894.8 225.1 954.3 292.4 952.3 375.8C969.2 286.7 1043 240.8 1161 251.9" stroke="#0a0a0b" strokeWidth="35.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </svg>
    </div>
  );
}

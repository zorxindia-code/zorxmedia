"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MediaProvider } from "@/providers/MediaProvider";
import { TransitionProvider } from "@/providers/TransitionProvider";

/**
 * The public site's chrome: header, loaders, page transitions and footer. The Content
 * Studio at /admin has its own layout and gets none of it.
 */
export function SiteShell({ chrome, intro, footer, children }: { chrome: ReactNode; intro: ReactNode; footer: ReactNode; children: ReactNode }) {
  const path = usePathname();
  if (path === "/admin" || path.startsWith("/admin/")) return <>{children}</>;
  return (
    <>
      {intro}
      <MediaProvider>
        <TransitionProvider chrome={chrome}>
          {children}
          {footer}
        </TransitionProvider>
      </MediaProvider>
    </>
  );
}

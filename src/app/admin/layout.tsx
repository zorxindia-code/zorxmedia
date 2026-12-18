import type { Metadata } from "next";
import type { ReactNode } from "react";
import { UiProvider } from "@/components/studio/ui";
import "./studio.css";

export const metadata: Metadata = {
  title: { default: "ZORX Content Studio", template: "%s · ZORX Content Studio" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

// Every studio page reads the signed-in user and live data: never cached, never static.
export const dynamic = "force-dynamic";

export default function StudioRoot({ children }: { children: ReactNode }) {
  return (
    <div className="zs">
      <UiProvider>{children}</UiProvider>
    </div>
  );
}

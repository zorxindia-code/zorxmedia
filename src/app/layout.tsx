import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { LabProbe } from "@/components/lab/LabProbe";
import { Dock } from "@/components/site/Dock";
import { MediaProvider } from "@/providers/MediaProvider";
import { TransitionProvider } from "@/providers/TransitionProvider";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ZORX Media", template: "%s | ZORX Media" },
  description: "ZORX Media makes video, photography, drone and social media content.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

// Before first paint: on a session's first direct visit to the hero, hold the
// headline so it can roll in. CSS shows it anyway after 3s if scripts fail.
const beforePaint = `try{if(location.pathname==="/"&&matchMedia("(min-width: 900px) and (pointer: fine)").matches&&!sessionStorage.getItem("zx:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="pending"}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={outfit.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: beforePaint }} />
      </head>
      <body>
        <a href="#page" className="zx-skip">
          Skip to content
        </a>
        {process.env.VERCEL_ENV !== "production" && <LabProbe />}
        <MediaProvider>
          <TransitionProvider
            chrome={
              <>
                <Header />
                <Dock />
              </>
            }
          >
            {children}
            <Footer />
          </TransitionProvider>
        </MediaProvider>
      </body>
    </html>
  );
}

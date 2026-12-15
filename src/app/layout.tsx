import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { IntroLoader } from "@/components/layout/IntroLoader";
import { PageLoader } from "@/components/layout/PageLoader";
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

// Before first paint: on a session's first direct visit to the hero, switch the intro
// loader on (see IntroLoader). If the app never starts, it switches itself off again.
const beforePaint = `try{if(location.pathname==="/"&&matchMedia("(min-width: 900px) and (pointer: fine)").matches&&!sessionStorage.getItem("zx:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement.dataset;d.intro="pending";setTimeout(function(){if(d.intro==="pending")delete d.intro},8000)}}catch(e){}`;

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
        <IntroLoader />
        {process.env.VERCEL_ENV !== "production" && <LabProbe />}
        <MediaProvider>
          <TransitionProvider
            chrome={
              <>
                <Header />
                <Dock />
                <PageLoader />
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

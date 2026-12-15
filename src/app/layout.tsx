import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { IntroLoader } from "@/components/layout/IntroLoader";
import { PageLoader } from "@/components/layout/PageLoader";
import { LabProbe } from "@/components/lab/LabProbe";
import { Dock } from "@/components/site/Dock";
import { organization, SITE } from "@/lib/content/site";
import { MediaProvider } from "@/providers/MediaProvider";
import { TransitionProvider } from "@/providers/TransitionProvider";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "block" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "ZORX Media", url: "./" },
  twitter: { card: "summary_large_image" },
  title: { default: "ZORX Media", template: "%s | ZORX Media" },
  description: "ZORX Media makes video, photography, drone and social media content in Dubai. A part of ZORX Interactive Agency.",
  // Only the real site is for search engines, never a preview or a local build.
  robots: process.env.VERCEL_ENV === "production" ? { index: true, follow: true } : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

// Before first paint: on a session's first direct visit to the hero, switch the intro
// loader on (see IntroLoader). If the app never starts, it switches itself off again.
// On a reload part-way down, or of a filtered list, the server's HTML is not what the
// visitor had, so it stays unpainted until TransitionProvider has put it right.
const beforePaint = `try{if(location.pathname==="/"&&matchMedia("(min-width: 900px) and (pointer: fine)").matches&&!sessionStorage.getItem("zx:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement.dataset;d.intro="pending";setTimeout(function(){if(d.intro==="pending")delete d.intro},8000)}}catch(e){}try{var r=document.documentElement.dataset,n=performance.getEntriesByType("navigation")[0],a=(sessionStorage.getItem("zx:at")||"").split("|");if((n&&n.type!=="navigate"&&a[0]===location.pathname&&+a[1]>0)||/[?&]service=/.test(location.search)){r.restore="";setTimeout(function(){delete r.restore},4000)}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={outfit.variable} suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/LOGO/ZORX-media-logo.png" fetchPriority="high" />
        <script dangerouslySetInnerHTML={{ __html: beforePaint }} />
      </head>
      <body>
        <a href="#page" className="zx-skip">
          Skip to content
        </a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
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

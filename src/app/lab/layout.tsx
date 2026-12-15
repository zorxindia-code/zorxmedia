import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Internal playground. Blocked on Vercel production unless ENABLE_LAB=1. */
export default function LabLayout({ children }: { children: ReactNode }) {
  if (process.env.VERCEL_ENV === "production" && process.env.ENABLE_LAB !== "1") notFound();
  return children;
}

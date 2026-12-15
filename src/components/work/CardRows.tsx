"use client";

import { useRef, type ReactNode } from "react";
import { useCardReveal } from "@/lib/motion/useCardReveal";

/** Wrap any layout of WorkCards to give it the shared entrance. */
export function CardRows({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useCardReveal(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

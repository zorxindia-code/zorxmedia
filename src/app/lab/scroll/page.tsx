import type { Metadata } from "next";
import { ScrollLab } from "@/components/lab/ScrollLab";
import { SplitHeading } from "@/components/motion/SplitHeading";

export const metadata: Metadata = { title: "Scroll" };

export default function Page() {
  return (
    <main className="pt-36 pb-40">
      <div className="zx-wrap mb-10">
        <SplitHeading as="h1" className="zx-display text-[length:var(--text-d2)]">
          Scroll engines
        </SplitHeading>
        <p className="zx-lead mt-6 max-w-[41rem]">Switch engines and scroll the same scene. Lenis is for mouse and trackpad only, so touch devices always stay on native scroll.</p>
      </div>
      <ScrollLab />
      <div className="h-[60svh]" />
    </main>
  );
}

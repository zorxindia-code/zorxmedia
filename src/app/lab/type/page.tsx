import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { still } from "@/lib/content/placeholders";

export const metadata: Metadata = { title: "Type and reveals" };

export default function Page() {
  return (
    <main className="zx-wrap pt-36 pb-40">
      <SplitHeading as="h1" className="zx-display text-[length:var(--text-d1)]">
        Letters roll from behind a mask
      </SplitHeading>

      <section className="zx-section grid items-end gap-10 md:grid-cols-2">
        <Reveal kind="frame" className="overflow-clip rounded-[var(--radius-frame)]">
          <Image src={still("fold", true)} alt="" width={900} height={1200} sizes="(min-width: 900px) 45vw, 100vw" className="w-full" />
        </Reveal>
        <div className="grid gap-8">
          <SplitHeading className="zx-display text-[length:var(--text-d3)]">The frame opens outward</SplitHeading>
          <Reveal kind="mask">
            <p className="zx-lead">This paragraph uncovers from top to bottom. Text that is already on screen at first load stays still.</p>
          </Reveal>
        </div>
      </section>

      <section className="zx-section">
        <SplitHeading className="zx-display text-[length:var(--text-d3)]">Children follow in turn</SplitHeading>
        <Reveal kind="stagger" className="mt-12 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {(["orbit", "signal", "tide", "stack"] as const).map((a) => (
            <Image key={a} src={still(a, true)} alt="" width={900} height={1200} sizes="(min-width: 900px) 25vw, (min-width: 640px) 50vw, 100vw" className="w-full rounded-[var(--radius-card)]" />
          ))}
        </Reveal>
      </section>
    </main>
  );
}

import { Beliefs } from "@/components/home/Beliefs";
import { Fan } from "@/components/home/Fan";
import { Featured } from "@/components/home/Featured";
import { ServiceRows } from "@/components/home/ServiceRows";
import { Hero } from "@/components/hero/Hero";
import { GrowBand } from "@/components/motion/GrowBand";
import { WordFill } from "@/components/motion/WordFill";
import { CallToAction } from "@/components/site/CallToAction";
import { Sticker } from "@/components/site/Sticker";
import { TransitionLink } from "@/providers/TransitionProvider";

export default function Home() {
  return (
    <main>
      <Hero />
      <ServiceRows />
      <Featured />
      <section className="zx-section zx-wrap zx-intro">
        <Sticker name="cameraman" className="zx-intro__sticker" sizes="(min-width: 900px) 25vw, 60vw" />
        <div>
          <WordFill className="zx-statement">We are a small crew with a wide reach. We plan the idea, shoot it, cut it and shape it for every place it needs to live.</WordFill>
          <TransitionLink href="/about" className="zx-button mt-10">
            About the studio
          </TransitionLink>
        </div>
      </section>
      <Beliefs />
      <div className="pt-[var(--section)]">
        <GrowBand folder="site/band" motion alt="Surfers on a clear blue sea, seen from above" />
      </div>
      <Fan />
      <CallToAction title="Got something worth filming?" sticker="lowrider" />
    </main>
  );
}

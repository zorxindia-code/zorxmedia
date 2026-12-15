import type { Metadata } from "next";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { CallToAction } from "@/components/site/CallToAction";
import { Sticker } from "@/components/site/Sticker";
import { getProjects } from "@/lib/content/projects";
import { WorkGrid } from "@/components/work/WorkGrid";

export const metadata: Metadata = { title: "Work", description: "Video, photography, drone and social media projects by ZORX Media." };

export default function Page() {
  return (
    <main>
      <div className="zx-wrap relative pt-[calc(var(--header)+4rem)]">
        <SplitHeading as="h1" className="zx-display text-[length:var(--text-d0)]">
          Made to be watched
        </SplitHeading>
        <Sticker name="stunt" className="zx-work__sticker" />
        <p className="zx-lead mt-6 mb-12 max-w-[34rem] text-muted">These are sample projects. They show how real work will appear here.</p>
        <WorkGrid projects={getProjects()} />
      </div>
      <CallToAction title="Yours could be next" sticker="ball" />
    </main>
  );
}

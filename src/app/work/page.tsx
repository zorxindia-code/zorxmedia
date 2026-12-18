import type { Metadata } from "next";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { CallToAction } from "@/components/site/CallToAction";
import { Sticker } from "@/components/site/Sticker";
import { btsView, siteProjects } from "@/lib/cms/public";
import { TransitionLink } from "@/providers/TransitionProvider";
import { WorkGrid } from "@/components/work/WorkGrid";

export const metadata: Metadata = { title: "Work", description: "Video, photography, drone and social media projects by ZORX Media." };

export default async function Page() {
  const projects = await siteProjects();
  const samples = projects.every((p) => p.placeholder !== false);
  const bts = (await btsView()).length > 0;
  return (
    <main>
      <div className="zx-wrap relative pt-[calc(var(--header)+4rem)]">
        <SplitHeading as="h1" className="zx-display text-[length:var(--text-d0)]">
          Made to be watched
        </SplitHeading>
        <Sticker name="stunt" className="zx-work__sticker" />
        <p className="zx-lead mt-6 mb-12 max-w-[34rem] text-muted">
          {samples ? "These are sample projects. They show how real work will appear here." : "Video, photography, drone and social media work for the people we make it with."}
        </p>
        <WorkGrid projects={projects} />
        {bts && (
          <p className="mt-12 flex justify-center">
            <TransitionLink href="/bts" className="zx-link text-lg font-semibold uppercase">
              Behind the scenes <span aria-hidden>→</span>
            </TransitionLink>
          </p>
        )}
      </div>
      <CallToAction title="Yours could be next" sticker="ball" />
    </main>
  );
}

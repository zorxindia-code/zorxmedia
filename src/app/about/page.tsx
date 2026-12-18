import type { Metadata } from "next";
import { Media } from "@/components/media/Media";
import { PlayReel } from "@/components/media/PlayReel";
import { GrowBand } from "@/components/motion/GrowBand";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { WordFill } from "@/components/motion/WordFill";
import { CallToAction } from "@/components/site/CallToAction";
import { PartOf } from "@/components/site/ContactLinks";
import { Credits } from "@/components/site/Credits";
import { Logo } from "@/components/site/Logo";
import { Sticker } from "@/components/site/Sticker";
import { CmsImage } from "@/components/media/CmsImage";
import { teamView } from "@/lib/cms/public";
import { reel } from "@/lib/content/site";

export const metadata: Metadata = { title: "About", description: "A small crew that plans, shoots and edits video, photography, drone and social media content." };

const crafts = ["Direction", "Camera", "Operating", "Crew", "Grip", "Sound", "Lenses", "Scouting"];
const values = [
  { name: "Clear before clever", text: "We agree on what it is for before we decide how it looks." },
  { name: "Small crew, full attention", text: "The people you meet at the start are the people on set." },
  { name: "Made to last", text: "Work that still holds up after the campaign has ended." },
];

export default async function Page() {
  const team = await teamView();
  return (
    <main>
      <section className="zx-about">
        <Credits />
        <SplitHeading as="h1" className="zx-display text-[length:var(--text-d2)]">
          Small crew. Big pictures.
        </SplitHeading>
      </section>

      <section className="zx-section zx-wrap zx-intro">
        <div>
          <WordFill className="zx-statement">ZORX Media creates video, photography, drone and social media content, from the first idea to the final file.</WordFill>
          <div className="zx-rule">
            <Logo alt="" className="h-14 w-auto" />
          </div>
          <p className="zx-lead max-w-[30rem] text-muted">We stay hands-on from plan to edit, so the thing you approved is the thing you get.</p>
          <p className="mt-6">
            <PartOf />
          </p>
        </div>
        <div data-film-frame className="zx-about__reel">
          <Media folder="site/reel" tall motion="visible" sizes="(min-width: 900px) 35vw, 100vw" className="size-full" />
          <PlayReel film={reel} label="Play the sample reel" />
        </div>
      </section>

      <section className="zx-section zx-wrap">
        <SplitHeading className="zx-display mb-12 text-[length:var(--text-d1)]">What goes into it</SplitHeading>
        <Reveal kind="stagger" className="zx-crafts">
          {crafts.map((c, i) => (
            <figure key={c}>
              <Media folder="site/about" n={i + 1} tall={i % 3 !== 1} sizes="(min-width: 900px) 25vw, 50vw" className="size-full" />
              <figcaption>{c}</figcaption>
            </figure>
          ))}
        </Reveal>
      </section>

      {team.length > 0 && (
        <section className="zx-section zx-wrap" aria-labelledby="crew">
          <SplitHeading className="zx-display mb-12 text-[length:var(--text-d1)]">The crew</SplitHeading>
          <Reveal kind="stagger" className="zx-crew">
            {team.map((m) => (
              <figure key={m.id}>
                <div className="zx-crew__photo">{m.photo && <CmsImage pic={m.photo} sizes="(min-width: 900px) 25vw, 50vw" alt={m.photo.alt || m.name} />}</div>
                <figcaption>
                  <h3>{m.name}</h3>
                  {m.role && <p className="text-muted">{m.role}</p>}
                  {m.bio && <p className="zx-crew__bio">{m.bio}</p>}
                  {m.links.length > 0 && (
                    <p className="zx-crew__links">
                      {m.links.map((l) => (
                        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="zx-link">
                          {l.label || new URL(l.url).hostname}
                        </a>
                      ))}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </Reveal>
        </section>
      )}

      <section className="zx-section zx-wrap relative">
        <SplitHeading className="zx-display mx-auto max-w-[12em] text-center text-[length:var(--text-d1)]">Good pictures start with good listening</SplitHeading>
        <Sticker name="guitar" className="zx-values__sticker" />
        <Reveal kind="stagger" className="zx-values">
          {values.map((v) => (
            <div key={v.name}>
              <h3>{v.name}</h3>
              <p>{v.text}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <div className="pt-[var(--section)]">
        <GrowBand folder="projects/amber-stage" motion alt="A concert crowd under yellow light" />
      </div>
      <CallToAction title="Come and make something" sticker="cameraman" />
    </main>
  );
}

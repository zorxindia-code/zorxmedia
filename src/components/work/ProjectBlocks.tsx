import { CmsImage } from "@/components/media/CmsImage";
import { LoopVideo } from "@/components/media/LoopVideo";
import { PlayReel } from "@/components/media/PlayReel";
import { Reveal } from "@/components/motion/Reveal";
import type { BlockView, Clip, Shown } from "@/lib/cms/view";

/** A video in the page: a muted loop while in view, and a button for the full film with sound. */
export function ClipFrame({ clip, title, className = "", sizes }: { clip: Clip; title: string; className?: string; sizes: string }) {
  return (
    <figure data-film-frame className={`zx-clip ${className}`} style={{ aspectRatio: `${clip.width} / ${clip.height}` }}>
      {clip.poster && <CmsImage pic={clip.poster} sizes={sizes} alt={clip.alt} />}
      <LoopVideo desktop={clip.src} poster={clip.poster?.src} className="zx-loop" />
      <PlayReel film={{ src: clip.src, poster: clip.poster?.src ?? "", title, ratio: clip.width / clip.height }} label="Play with sound" />
      {clip.caption && <figcaption className="zx-clip__caption">{clip.caption}</figcaption>}
    </figure>
  );
}

function Item({ item, sizes, title, ratio }: { item: Shown; sizes: string; title: string; ratio?: string }) {
  if (item.kind === "video") return <ClipFrame clip={item.clip} title={title} sizes={sizes} />;
  const { pic } = item;
  return (
    <figure className="zx-block__pic" style={{ aspectRatio: ratio ?? `${pic.width} / ${pic.height}` }}>
      <CmsImage pic={pic} sizes={sizes} />
      {pic.caption && <figcaption>{pic.caption}</figcaption>}
    </figure>
  );
}

const SIZES: Record<BlockView["type"], string> = {
  landscape: "(min-width: 900px) 92vw, 100vw",
  portrait: "(min-width: 900px) 46vw, 100vw",
  two: "(min-width: 900px) 46vw, 100vw",
  three: "(min-width: 900px) 30vw, 100vw",
  video: "(min-width: 900px) 92vw, 100vw",
  reel: "(min-width: 900px) 34vw, 80vw",
  mixed: "(min-width: 900px) 46vw, 100vw",
};

/** The gallery an editor built: a fixed set of layouts, no free styling. */
export function ProjectBlocks({ blocks, title }: { blocks: BlockView[]; title: string }) {
  return (
    <div className="zx-blocks zx-wrap">
      {blocks.map((b) => (
        <Reveal key={b.id}>
          <div className="zx-block" data-type={b.type}>
            {b.items.map((item, i) => (
              <Item key={item.id + i} item={item} title={title} sizes={SIZES[b.type]} ratio={b.type === "two" || b.type === "three" ? (b.type === "three" ? "4 / 5" : "4 / 3") : undefined} />
            ))}
          </div>
        </Reveal>
      ))}
    </div>
  );
}

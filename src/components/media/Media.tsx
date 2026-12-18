import Image from "next/image";
import { loop, still } from "@/lib/content/site";
import type { Clip, Pic } from "@/lib/cms/view";
import { CmsImage } from "./CmsImage";
import { LoopVideo } from "./LoopVideo";

type Props = {
  folder: string;
  n?: number;
  alt?: string;
  sizes?: string;
  eager?: boolean;
  className?: string;
  /** Adds the folder's loop over the still. */
  motion?: "visible" | "hover";
  tall?: boolean;
  /** Content Studio media in place of the folder's files: a picture, a video, or both. */
  pic?: Pic | null;
  clip?: Clip | null;
};

/** Still first, sized by next/image. The loop fades in over it once it is really playing. */
export function Media({ folder, n = 1, alt = "", sizes = "100vw", eager, className = "", motion, tall, pic, clip }: Props) {
  const still_ = pic ?? clip?.poster;
  if (still_ || clip)
    return (
      <div className={`zx-media ${className}`}>
        {still_ && <CmsImage pic={still_} sizes={sizes} eager={eager} alt={alt || still_.alt} />}
        {clip && <LoopVideo desktop={clip.src} poster={clip.poster?.src} when={motion ?? "visible"} className={`zx-loop ${motion === "hover" ? "zx-preview" : ""}`} />}
      </div>
    );
  return (
    <div className={`zx-media ${className}`}>
      <Image src={still(folder, n, tall)} alt={alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} decoding={eager ? "sync" : "async"} />
      {motion && <LoopVideo {...loop(folder)} when={motion} className={`zx-loop ${motion === "hover" ? "zx-preview" : ""}`} />}
    </div>
  );
}

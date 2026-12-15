import Image from "next/image";
import { loop, still } from "@/lib/content/site";
import { LoopVideo } from "./LoopVideo";

type Props = { folder: string; n?: number; alt?: string; sizes?: string; eager?: boolean; className?: string; /** Adds the folder's loop over the still. */ motion?: "visible" | "hover"; tall?: boolean };

/** Still first, sized by next/image. The loop fades in over it once it is really playing. */
export function Media({ folder, n = 1, alt = "", sizes = "100vw", eager, className = "", motion, tall }: Props) {
  return (
    <div className={`zx-media ${className}`}>
      <Image src={still(folder, n, tall)} alt={alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} decoding={eager ? "sync" : "async"} />
      {motion && <LoopVideo {...loop(folder)} when={motion} className={`zx-loop ${motion === "hover" ? "zx-preview" : ""}`} />}
    </div>
  );
}

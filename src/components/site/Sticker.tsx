import Image from "next/image";
import { cameraman, stickers, type StickerName } from "@/lib/content/site";

/** Decorative die-cut accent. */
export function Sticker({ name, className = "", sizes = "20vw" }: { name: StickerName; className?: string; sizes?: string }) {
  const s = [cameraman, ...stickers].find((x) => x.name === name)!;
  return <Image src={s.src} alt="" width={s.w} height={s.h} sizes={sizes} className={`zx-sticker ${className}`} />;
}

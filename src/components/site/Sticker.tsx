import Image from "next/image";
import { stickers, type StickerName } from "@/lib/content/site";

/** Decorative die-cut accent. */
export function Sticker({ name, className = "" }: { name: StickerName; className?: string }) {
  const s = stickers.find((x) => x.name === name)!;
  return <Image src={s.src} alt="" width={s.w} height={s.h} sizes="20vw" className={`zx-sticker ${className}`} />;
}

import Image from "next/image";

/**
 * The official logo, never recoloured or cropped. It is black on transparent,
 * so it must sit on white or another light surface. Size it with a height.
 * One 17 kB file serves every size, so it downloads once for the whole site.
 */
export function Logo({ className = "", eager, alt = "ZORX Media" }: { className?: string; eager?: boolean; alt?: string }) {
  return <Image src="/LOGO/ZORX-media-logo.png" alt={alt} width={1920} height={774} unoptimized loading={eager ? "eager" : "lazy"} decoding={eager ? "sync" : "async"} className={`zx-logo ${className}`} />;
}

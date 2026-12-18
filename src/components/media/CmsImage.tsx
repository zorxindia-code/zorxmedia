import type { Pic } from "@/lib/cms/view";

type Props = { pic: Pic; sizes: string; eager?: boolean; className?: string; alt?: string; fill?: boolean };

/**
 * A Content Studio picture. Its sizes were made when it was uploaded, so the browser
 * picks one from srcset and no image-optimisation service is involved.
 */
export function CmsImage({ pic, sizes, eager, className = "", alt, fill = true }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-sized responsive variants from R2
    <img
      src={pic.src}
      srcSet={pic.srcSet}
      sizes={sizes}
      width={pic.width}
      height={pic.height}
      alt={alt ?? pic.alt}
      loading={eager ? "eager" : "lazy"}
      decoding={eager ? "sync" : "async"}
      fetchPriority={eager ? "high" : undefined}
      className={`${fill ? "zx-cms-fill" : ""} ${className}`}
    />
  );
}

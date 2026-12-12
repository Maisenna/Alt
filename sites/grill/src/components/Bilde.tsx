import type { Bildekilde } from "@/content/side";

/** Bilde med AVIF og WebP i flere bredder. Bildene er komprimert på forhånd med scripts/komprimer.py. */
export function Bilde({
  kilde,
  sizes,
  prioritet = false,
  className,
}: {
  kilde: Bildekilde;
  sizes: string;
  prioritet?: boolean;
  className?: string;
}) {
  const sett = (ext: string) => kilde.bredder.map((b) => `/bilder/${kilde.navn}-${b}.${ext} ${b}w`).join(", ");
  const storst = kilde.bredder[kilde.bredder.length - 1];
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={sett("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={sett("webp")} sizes={sizes} />
      <img
        src={`/bilder/${kilde.navn}-${kilde.bredder[0]}.webp`}
        width={storst}
        height={Math.round(storst / kilde.forhold)}
        alt={kilde.alt}
        loading={prioritet ? "eager" : "lazy"}
        fetchPriority={prioritet ? "high" : "auto"}
        decoding={prioritet ? "sync" : "async"}
      />
    </picture>
  );
}

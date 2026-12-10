/** Bilde fra public/bilder i AVIF og WebP med flere bredder (laget av scripts/optimize_images.py). */
const WIDTHS: Record<string, number[]> = { hero: [960, 1600, 2400], pakke: [480, 800, 1200], scene: [640, 1100, 1600] };
const RATIO: Record<string, [number, number]> = { hero: [2688, 1520], pakke: [2336, 1744], scene: [2048, 1360] };

export function Picture({ name, alt, sizes, priority = false, className }: { name: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const kind = name.split("-")[0];
  const ws = WIDTHS[kind];
  const [w, h] = RATIO[kind];
  const set = (ext: string) => ws.map((x) => `/bilder/${name}-${x}.${ext} ${x}w`).join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        className={className}
        src={`/bilder/${name}-${ws[1]}.webp`}
        alt={alt}
        width={w}
        height={h}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
      />
    </picture>
  );
}

/** Merket «Illustrasjon» på alle AI-bilder: de viser ikke en ekte installasjon. */
export function IllustrationTag() {
  return <span className="illu-tag">Illustrasjon</span>;
}

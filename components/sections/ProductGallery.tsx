import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ImageView, ProductImage } from "@/types/product";

const VIEW_ORDER: ImageView[] = ["front", "angle", "side", "model", "detail"];

/** Photos in a fixed order (front first), whatever order they were listed in. */
function sortByView(images: ProductImage[]): ProductImage[] {
  const rank = (image: ProductImage) => (image.view ? VIEW_ORDER.indexOf(image.view) : -1);
  return images
    .map((image, index) => ({ image, index }))
    .sort((a, b) => (rank(a.image) === rank(b.image) ? a.index - b.index : rank(a.image) - rank(b.image)))
    .map(({ image }) => image);
}

interface ProductGalleryProps {
  images: ProductImage[];
  /** Tailwind background class for the color-block tile shown while a product has only one photo. */
  blockClassName: string;
  /** Overlaid on the first photo, e.g. the discount badge. */
  badge?: ReactNode;
}

/**
 * Product photos. Phones: one photo at a time, swiped sideways, with dots.
 * Desktop: the first photo large, the rest in a two-column grid below it.
 * Model (on-face) shots fill their tile; product shots sit on white.
 */
export default function ProductGallery({ images, blockClassName, badge }: ProductGalleryProps) {
  const t = useTranslation();
  const photos = sortByView(images);
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const [first, ...rest] = photos;
  if (!first) return null;

  const onScroll = () => {
    const el = track.current;
    if (el) setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  const goTo = (index: number) => {
    const el = track.current;
    el?.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div aria-label={t.productPage.galleryLabel} role="region" className="self-start">
      {/* Phones: swipeable strip */}
      <div className="md:hidden">
        <div ref={track} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((image, index) => (
            <div key={image.url} className="relative aspect-square w-full shrink-0 snap-center bg-white">
              <Photo image={image} priority={index === 0} sizes="100vw" />
              {index === 0 && badge}
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <div className="mt-3 flex justify-center gap-2">
            {photos.map((image, index) => (
              <button
                key={image.url}
                type="button"
                onClick={() => goTo(index)}
                aria-label={formatTranslation(t.productPage.photoOf, { index: index + 1, total: photos.length })}
                aria-current={active === index}
                className={cn("h-1.5 rounded-full transition-all", active === index ? "w-6 bg-ink" : "w-1.5 bg-ink/25")}
              />
            ))}
          </div>
        )}
      </div>

      {/* Desktop: large first photo + grid */}
      <div className="hidden grid-cols-2 gap-2 md:grid">
        <div className="relative col-span-2 aspect-[4/3] bg-white">
          <Photo image={first} priority sizes="(min-width: 1024px) 58vw, 100vw" />
          {badge}
        </div>
        {rest.length > 0
          ? rest.map((image, index) => (
              <div
                key={image.url}
                className={cn(
                  "relative bg-white",
                  // An odd last photo spans both columns so the grid never ends half-empty.
                  rest.length % 2 === 1 && index === rest.length - 1 ? "col-span-2 aspect-[2/1]" : "aspect-square"
                )}
              >
                <Photo image={image} sizes="(min-width: 1024px) 29vw, 50vw" />
              </div>
            ))
          : (
              <div aria-hidden="true" className={cn("relative col-span-2 aspect-[2/1]", blockClassName)}>
                <Image src={first.url} alt="" fill sizes="(min-width: 1024px) 58vw, 100vw" className="object-contain p-8 photo-cutout md:p-12" />
              </div>
            )}
      </div>
    </div>
  );
}

function Photo({ image, priority = false, sizes }: { image: ProductImage; priority?: boolean; sizes: string }) {
  const isModelShot = image.view === "model";
  return (
    <Image
      src={image.url}
      alt={image.alt}
      fill
      priority={priority}
      sizes={sizes}
      className={isModelShot ? "object-cover" : "object-contain p-6 md:p-10"}
    />
  );
}

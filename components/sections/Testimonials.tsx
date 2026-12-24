import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { getModel } from "@/lib/catalog";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { productHref } from "@/lib/models";
import { cn } from "@/lib/utils";

/** Brand colors handed out to the cards in turn: quote mark + the bar beside the name. */
const ACCENTS = [
  { text: "text-primary", bar: "border-primary" },
  { text: "text-accent-pink", bar: "border-accent-pink" },
  { text: "text-accent-blue", bar: "border-accent-blue" },
  { text: "text-accent-orange", bar: "border-accent-orange" },
] as const;

/**
 * "Real people. Real blinks." — customer reviews on white, below the store
 * banner. Cards scroll sideways (swipe on phones, arrows from 640px up) with a
 * thin progress line underneath. Each card links to the frame the customer
 * wears. The reviews live in `testimonials.items` in `locales/en.json`.
 *
 * NOT SHOWN ANYWHERE YET: the reviews are samples, and made-up reviews must
 * not be presented as real. Before adding this section back to
 * `pages/index.tsx` (after StoreBanner), replace them with real customer
 * reviews (with permission); see docs/guidelines/Memory.md.
 */
export default function Testimonials() {
  const t = useTranslation();
  const items = t.testimonials.items;
  const trackRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ back: false, forward: false, start: 0, size: 1 });

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth;
    setScroll({
      back: track.scrollLeft > 4,
      forward: track.scrollLeft + track.clientWidth < max - 4,
      start: max ? track.scrollLeft / max : 0,
      size: max ? track.clientWidth / max : 1,
    });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const scrollByView = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth * 0.9, behavior: "smooth" });
  };

  if (items.length === 0) return null;

  const arrow = "grid h-11 w-11 place-items-center bg-ink text-white transition-opacity hover:opacity-80 disabled:opacity-20";

  return (
    <section aria-labelledby="testimonials-heading" className="w-full bg-white py-12 md:py-16">
      <div className="mx-auto w-full max-w-section px-4 md:px-8 lg:px-12">
        <div className="mb-7 flex items-end justify-between gap-6 md:mb-9">
          <div>
              <h2
                id="testimonials-heading"
                className="font-display text-[38px] font-extrabold uppercase leading-[0.9] tracking-[-0.01em] text-text-primary sm:text-[56px]"
              >
                {/* One sentence per line until there's room for both on one line. */}
                <span className="block lg:inline">{t.testimonials.heading.lead}</span>{" "}
                <em className="block pr-1 italic text-accent-pink lg:inline">{t.testimonials.heading.accent}</em>
              </h2>
              <p className="mt-3 whitespace-pre-line text-small text-text-secondary">{t.testimonials.intro}</p>
          </div>

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            <button type="button" aria-label={t.carousel.previous} onClick={() => scrollByView(-1)} disabled={!scroll.back} className={arrow}>
              <ChevronLeft size={22} strokeWidth={2} />
            </button>
            <button type="button" aria-label={t.carousel.next} onClick={() => scrollByView(1)} disabled={!scroll.forward} className={arrow}>
              <ChevronRight size={22} strokeWidth={2} />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          onScroll={update}
          className={cn(
            "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:gap-4 md:-mx-8 md:scroll-px-8 md:px-8 lg:mx-0 lg:scroll-px-0 lg:px-0",
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          )}
        >
          {items.map((item, index) => {
            const accent = ACCENTS[index % ACCENTS.length]!;
            const product = getModel(item.model)[0];
            const photo = product?.images[0];
            return (
              <figure
                key={item.name}
                className="flex w-[85%] shrink-0 snap-start flex-col bg-surface p-5 sm:w-[calc((100%-1rem)/2)] sm:p-6 lg:w-[calc((100%-2rem)/3)]"
              >
                <div className="flex items-start justify-between">
                  <Quote aria-hidden="true" size={34} strokeWidth={0} className={cn("-ml-1 fill-current", accent.text)} />
                  <span role="img" aria-label={formatTranslation(t.testimonials.rating, { rating: item.rating })} className="flex gap-0.5">
                    {Array.from({ length: 5 }, (_, star) => (
                      <Star
                        key={star}
                        size={15}
                        strokeWidth={0}
                        className={star < item.rating ? "fill-ink" : "fill-ink/15"}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                </div>

                <blockquote className="mt-4 flex-1 text-body text-ink">{item.quote}</blockquote>

                {/* Name and details beside a short bar in the card's color */}
                <figcaption className={cn("mt-6 border-l-4 pl-3", accent.bar)}>
                  <span className="block font-display text-2xl font-bold uppercase leading-none text-text-primary">{item.name}</span>
                  <span className="mt-1.5 block text-[11px] uppercase tracking-[0.06em] text-text-secondary">
                    {item.place} · {item.channel === "store" ? t.testimonials.inStore : t.testimonials.online}
                  </span>
                </figcaption>

                {product && (
                  <Link
                    href={productHref(product)}
                    className="group mt-5 flex items-center gap-3 bg-white p-2 pr-3 ring-1 ring-inset ring-ink/10 transition hover:ring-ink"
                  >
                    {photo && (
                      <span className="relative h-10 w-14 shrink-0">
                        <Image src={photo.url} alt="" fill sizes="56px" className="object-contain" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] uppercase tracking-[0.08em] text-text-secondary">{t.testimonials.wearing}</span>
                      <span className="block font-display text-lg font-bold uppercase leading-none text-text-primary">{product.name}</span>
                    </span>
                    <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-ink transition-transform group-hover:translate-x-1" />
                  </Link>
                )}
              </figure>
            );
          })}
        </div>

        {/* How far along the row you are */}
        <div aria-hidden="true" className="relative mt-5 h-[3px] w-full overflow-hidden bg-ink/10 md:mt-6">
          <div
            className="absolute inset-y-0 bg-ink transition-[left,width] duration-150"
            style={{ left: `${scroll.start * 100}%`, width: `${Math.min(scroll.size, 1) * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { siteImages } from "@/lib/images";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SLIDE_DURATION_MS = 3500;

interface HeroSlide {
  key: keyof typeof siteImages.hero;
  href: string;
}

const slides: HeroSlide[] = [
  { key: "women", href: "/category/women" },
  { key: "men", href: "/category/men" },
  { key: "gifts", href: "/category/all" },
];

/**
 * Homepage slideshow. Each slide is one link. The banners have their headline
 * and button printed on them and are always shown whole, at their own
 * 1926 × 660 shape, on every screen. The same words sit underneath as
 * hidden text for screen readers and Google.
 * Auto-plays for everyone, even with reduced motion turned on (owner's
 * choice). Pauses on mouse hover and keyboard focus.
 */
export default function Hero() {
  const t = useTranslation();
  const [active, setActive] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isPaused = isHovered || isFocused;

  // Restarts on every slide change, so picking a dot always gives that slide its full time.
  useEffect(() => {
    if (isPaused) return;
    const timer = setTimeout(() => setActive((current) => (current + 1) % slides.length), SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [active, isPaused]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.hero.label}
      className="relative w-full overflow-hidden"
      onPointerEnter={(event) => event.pointerType === "mouse" && setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={(event) => setIsFocused(event.target.matches(":focus-visible"))}
      onBlur={() => setIsFocused(false)}
    >
      {/* Slides share one grid cell, so the section is as tall as the tallest and never jumps. */}
      <div className="grid">
        {slides.map(({ key, href }, index) => {
          const text = t.hero.slides[key];
          const image = siteImages.hero[key];
          const Heading = index === 0 ? "h1" : "h2";
          return (
            <Link
              key={key}
              href={href}
              className={cn(
                "col-start-1 row-start-1 block transition-[opacity,visibility] duration-700 motion-reduce:transition-none",
                "focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-ink",
                // `invisible` also takes hidden slides out of the tab order and stops clicks on them.
                index === active ? "visible opacity-100" : "invisible opacity-0"
              )}
            >
              {/* Real width and height: the picture scales to the screen width, never cropped or stretched. */}
              <Image
                src={image.url}
                alt={image.alt}
                width={1926}
                height={660}
                priority={index === 0}
                sizes="100vw"
                className="block h-auto w-full"
              />
              <div className="sr-only">
                <Heading className="font-display text-[44px] font-extrabold uppercase leading-[0.9]">
                  {text.lineOne} <em className="block italic">{text.lineTwo}</em>
                </Heading>
                <p className="mt-3 text-small font-semibold">{text.subtext}</p>
                <span className="mt-4 inline-block border-b-2 border-current pb-0.5 text-small font-semibold uppercase tracking-[0.08em]">
                  {text.cta}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="absolute inset-x-0 bottom-1 flex justify-center md:bottom-2">
        {slides.map(({ key }, index) => (
          <button
            key={key}
            type="button"
            aria-label={formatTranslation(t.hero.goToSlide, { number: index + 1, total: slides.length })}
            aria-current={index === active ? "true" : undefined}
            onClick={() => setActive(index)}
            className="grid h-10 w-10 place-items-center"
          >
            {/* Ink and white together stay visible on every banner color. */}
            <span
              className={cn(
                "rounded-full border-2 transition-all",
                index === active ? "h-4 w-4 border-white bg-ink" : "h-3 w-3 border-ink bg-white"
              )}
            />
          </button>
        ))}
      </div>
    </section>
  );
}

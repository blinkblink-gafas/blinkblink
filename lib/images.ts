/**
 * Every photo on the site that isn't a product photo lives here, so swapping
 * in real brand photography is a one-file change. Product photos live on each
 * product in `lib/mockData.ts`.
 *
 * To use your own image: put the file in `public/images/` and replace the
 * `url` with its path, e.g. `url: "/images/hero.jpg"`. Nothing else changes.
 *
 * Lifestyle photos are free Unsplash placeholders (unsplash.com/license —
 * free for commercial use, no attribution required). Collection tiles reuse
 * product photos from `public/images/products/`.
 */

export interface SiteImage {
  url: string;
  alt: string;
}

/** Builds a sized Unsplash CDN URL from a photo id ("1584036553516-bf83210aa16c"). */
export function unsplash(photoId: string, width = 1200): string {
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${width}&q=80`;
}

export const siteImages = {
  /**
   * Homepage slideshow banners, 1926 × 660. The headline and button are part
   * of each picture (left half); the same words live in `hero.slides` in
   * `locales/en.json`, so change both together.
   */
  hero: {
    women: {
      url: "/images/banners/hero-women.png",
      alt: "Woman wearing tortoiseshell blink sunglasses",
    },
    men: {
      url: "/images/banners/hero-men.png",
      alt: "Man wearing black blink sunglasses with orange lenses",
    },
    gifts: {
      url: "/images/banners/hero-gifts.png",
      alt: "Man and woman wearing blink sunglasses",
    },
  },
  /**
   * Store banner above the newsletter, 1920 × 673. The headline and address are
   * part of the picture; the same words live in `storeBanner` in
   * `locales/en.json`, so change both together.
   */
  store: {
    url: "/images/banners/store.png",
    alt: "The blink blink store in Barcelona. Visit our store today: Carrer de la Portaferrissa, 28, Ciutat Vella, 08002, Barcelona, Spain",
  },
  /** Editorial tile inside the category grid. */
  editorial: {
    url: unsplash("1778844699006-cded6a38d898", 1000),
    alt: "Man wearing white sunglasses with orange mirrored lenses",
  },
  /** Collection tiles — product shots on a white background, shown on a color block. */
  categories: {
    men: {
      url: "/images/products/captain-1.jpg",
      alt: "Black double-bridge aviator sunglasses",
    },
    women: {
      url: "/images/products/kitty-1.jpg",
      alt: "Tortoiseshell cat-eye sunglasses",
    },
    classic: {
      url: "/images/products/havana-1.jpg",
      alt: "Tortoiseshell round sunglasses",
    },
  },
} satisfies Record<string, SiteImage | Record<string, SiteImage>>;

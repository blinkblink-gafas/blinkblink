/**
 * The site's public address. Canonical links, Open Graph URLs, structured
 * data, the sitemap and robots.txt are all built from it.
 *
 * Set NEXT_PUBLIC_SITE_URL to override it (for example on a staging
 * deployment); otherwise the production domain is used.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.blinkblink.es").replace(/\/+$/, "");

/** Turns a site-relative path ("/product/midnight") into a full URL. Full URLs pass through unchanged. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The brand's official social profiles (schema.org `sameAs`), so search engines link them to the site. */
export const SOCIAL_PROFILES: string[] = ["https://www.instagram.com/blinkblink.es/"];

/** The business address, as shown to search engines in the brand's structured data. */
export const BUSINESS_ADDRESS = {
  streetAddress: "Carrer de la Portaferrissa",
  addressLocality: "Barcelona",
  postalCode: "08002",
  addressCountry: "ES",
} as const;

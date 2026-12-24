import { CATEGORY_SLUGS, getModel, listModelSlugs } from "@/lib/catalog";
import { modelSlug } from "@/lib/models";
import { BUSINESS_ADDRESS, SOCIAL_PROFILES, absoluteUrl } from "@/lib/site";
import type { Product } from "@/types/product";

/**
 * Search-engine helpers: schema.org structured data (JSON-LD) for the
 * `Seo` component, plus the contents of /sitemap.xml and /robots.txt.
 */

export type JsonLd = Record<string, unknown>;

/** Who sells here. Lets Google tie the site, its social profiles and its address to the brand name. */
export function organizationJsonLd(brandName: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brandName,
    url: absoluteUrl("/"),
    sameAs: SOCIAL_PROFILES,
    address: { "@type": "PostalAddress", ...BUSINESS_ADDRESS },
  };
}

/** The site itself. Google uses this for the site name shown above results. */
export function websiteJsonLd(brandName: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brandName,
    url: absoluteUrl("/"),
  };
}

export interface BreadcrumbItem {
  name: string;
  /** Site-relative path, e.g. "/category/men". */
  path: string;
}

/** The Home › Collection › Product trail, shown in place of the bare URL in results. */
export function breadcrumbJsonLd(items: BreadcrumbItem[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Product markup so search results can show price, stock and rating. */
export function productJsonLd(product: Product, brandName: string): JsonLd {
  const url = absoluteUrl(`/product/${modelSlug(product)}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((image) => absoluteUrl(image.url)),
    sku: product.id,
    url,
    color: product.colors.join(", "),
    // Colors of the same model share this, so search engines can group them.
    inProductGroupWithID: product.model ?? product.slug,
    brand: { "@type": "Brand", name: brandName },
    // Search engines reject ratings without reviews, so leave it out until there are some.
    ...(product.reviewCount > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: product.rating,
        reviewCount: product.reviewCount,
      },
    }),
    offers: {
      "@type": "Offer",
      url,
      price: product.price,
      priceCurrency: product.currency,
      itemCondition: "https://schema.org/NewCondition",
      availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
}

export interface SitemapEntry {
  /** Site-relative path. */
  path: string;
  /** Site-relative or absolute image URLs, for Google Images. */
  images?: string[];
}

/** Every page worth indexing. Cart, checkout, search, wishlist and account are left out (they are `noindex`). */
export function sitemapEntries(): SitemapEntry[] {
  return [
    { path: "/" },
    { path: "/about" },
    ...CATEGORY_SLUGS.map((slug) => ({ path: `/category/${slug}` })),
    ...listModelSlugs().map((slug) => ({
      path: `/product/${slug}`,
      images: getModel(slug).flatMap((product) => product.images.map((image) => image.url)),
    })),
  ];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSitemapXml(entries: SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const images = (entry.images ?? [])
      .map((image) => `<image:image><image:loc>${escapeXml(absoluteUrl(image))}</image:loc></image:image>`)
      .join("");
    return `<url><loc>${escapeXml(absoluteUrl(entry.path))}</loc>${images}</url>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

export function buildRobotsTxt(): string {
  return ["User-agent: *", "Allow: /", "Disallow: /api/", "Disallow: /admin", "Disallow: /checkout", "", `Sitemap: ${absoluteUrl("/sitemap.xml")}`, ""].join("\n");
}

import { describe, expect, it } from "vitest";
import { getProduct, listModelSlugs } from "@/lib/catalog";
import {
  breadcrumbJsonLd,
  buildRobotsTxt,
  buildSitemapXml,
  organizationJsonLd,
  productJsonLd,
  sitemapEntries,
  websiteJsonLd,
} from "@/lib/seo";
import { BUSINESS_ADDRESS, SITE_URL, absoluteUrl } from "@/lib/site";

describe("absoluteUrl", () => {
  it("prefixes site-relative paths and leaves full URLs alone", () => {
    expect(absoluteUrl("/product/midnight")).toBe(`${SITE_URL}/product/midnight`);
    expect(absoluteUrl("about")).toBe(`${SITE_URL}/about`);
    expect(absoluteUrl("https://images.unsplash.com/x.jpg")).toBe("https://images.unsplash.com/x.jpg");
  });

  it("has no trailing slash on the site URL", () => {
    expect(SITE_URL.endsWith("/")).toBe(false);
  });
});

describe("structured data", () => {
  it("describes the brand and the site", () => {
    expect(organizationJsonLd("blink blink")).toMatchObject({ "@type": "Organization", name: "blink blink", url: `${SITE_URL}/` });
    expect(organizationJsonLd("blink blink")).toMatchObject({
      sameAs: ["https://www.instagram.com/blinkblink.es/", "https://www.linkedin.com/company/blinkblink-es/"],
      address: { "@type": "PostalAddress", ...BUSINESS_ADDRESS },
    });
    expect(websiteJsonLd("blink blink")).toMatchObject({ "@type": "WebSite", name: "blink blink", url: `${SITE_URL}/` });
  });

  it("numbers breadcrumb items from 1 with full URLs", () => {
    const data = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Men", path: "/category/men" },
    ]);
    expect(data.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Men", item: `${SITE_URL}/category/men` },
    ]);
  });

  it("gives products full image URLs, price and stock", () => {
    const product = getProduct("midnight")!;
    const data = productJsonLd(product, "blink blink");
    expect(data.url).toBe(`${SITE_URL}/product/midnight`);
    expect(data.image).toEqual(product.images.map((image) => absoluteUrl(image.url)));
    expect(data.offers).toMatchObject({
      price: product.price,
      priceCurrency: "EUR",
      availability: "https://schema.org/InStock",
    });
    expect(productJsonLd({ ...product, inStock: false }, "blink blink").offers).toMatchObject({
      availability: "https://schema.org/OutOfStock",
    });
  });
});

describe("sitemap", () => {
  it("lists the homepage, about, every collection and every product, and no private pages", () => {
    const paths = sitemapEntries().map((entry) => entry.path);
    expect(paths).toEqual(expect.arrayContaining(["/", "/about", "/category/all", "/category/men", "/category/women", "/category/classic"]));
    for (const slug of listModelSlugs()) expect(paths).toContain(`/product/${slug}`);
    expect(paths).not.toContain("/product/soho-honey-blue");
    for (const page of ["/cart", "/checkout", "/search", "/wishlist", "/account"]) expect(paths).not.toContain(page);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("builds valid-looking XML with escaped full URLs and product images", () => {
    const xml = buildSitemapXml([{ path: "/a?b=1&c=2", images: ["/images/x.jpg"] }]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain(`<loc>${SITE_URL}/a?b=1&amp;c=2</loc>`);
    expect(xml).toContain(`<image:loc>${SITE_URL}/images/x.jpg</image:loc>`);
    expect(xml.trim().endsWith("</urlset>")).toBe(true);
  });
});

describe("robots.txt", () => {
  it("allows crawling, blocks the API and points at the sitemap", () => {
    const robots = buildRobotsTxt();
    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });
});

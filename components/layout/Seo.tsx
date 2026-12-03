import Head from "next/head";
import { useRouter } from "next/router";
import { useTranslation } from "@/lib/i18n";
import type { JsonLd } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export interface SeoProps {
  title: string;
  description?: string;
  /** Site-relative (e.g. "/images/products/midnight-1.jpg") or absolute image URL. */
  image?: string;
  type?: "website" | "product";
  /** Structured data (schema.org JSON-LD), one script tag per object. Builders live in lib/seo.ts. */
  jsonLd?: JsonLd | JsonLd[];
  noIndex?: boolean;
}

/** Per-page <title>, description, canonical, Open Graph/Twitter tags and JSON-LD. */
export default function Seo({ title, description, image, type = "website", jsonLd, noIndex }: SeoProps) {
  const router = useRouter();
  const t = useTranslation();
  const metaDescription = description ?? t.pages.home.description;
  const url = absoluteUrl(router.asPath.split(/[?#]/)[0] || "/");
  const imageUrl = image ? absoluteUrl(image) : undefined;
  const jsonLdBlocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={metaDescription} />
      <meta name="robots" content={noIndex ? "noindex, follow" : "index, follow, max-image-preview:large"} />
      <link rel="canonical" href={url} />

      <meta property="og:site_name" content={t.common.brandName} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:type" content={type === "product" ? "product" : "website"} />
      <meta property="og:url" content={url} />
      {imageUrl && <meta property="og:image" content={imageUrl} />}
      <meta name="twitter:card" content={imageUrl ? "summary_large_image" : "summary"} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={metaDescription} />
      {imageUrl && <meta name="twitter:image" content={imageUrl} />}

      {jsonLdBlocks.map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          // JSON.stringify output with "<" escaped can't break out of the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block).replace(/</g, "\\u003c") }}
        />
      ))}
    </Head>
  );
}

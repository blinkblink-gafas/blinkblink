import Image from "next/image";
import Section from "@/components/ui/Section";
import { siteImages } from "@/lib/images";
import { useTranslation } from "@/lib/i18n";

/**
 * Full-width store banner, shown exactly as the owner designed it: the
 * headline and address are part of the picture. No animation and no hover
 * effect (owner's choice). The same words are written out for screen readers
 * and search engines, and the banner opens the address in Google Maps.
 */
export default function StoreBanner() {
  const t = useTranslation();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.storeBanner.mapsSearch)}`;

  return (
    <Section contained={false} className="pb-0 md:pb-0 lg:pb-0" aria-labelledby="store-banner-heading">
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        // Phones (under 768px): only the middle half of the picture, 25% cut off
        // each side, so the banner is twice as tall and the address is readable.
        // Tablet and up: the whole picture.
        className="relative block aspect-[960/673] overflow-hidden focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-primary md:aspect-[1920/673]"
      >
        <Image
          src={siteImages.store.url}
          alt={siteImages.store.alt}
          fill
          sizes="(max-width: 767px) 200vw, 100vw"
          className="object-cover object-center"
        />
        <div className="sr-only">
          <h2 id="store-banner-heading">
            {t.storeBanner.heading.lead} {t.storeBanner.heading.accent} {t.storeBanner.heading.trail}
          </h2>
          <p>{t.storeBanner.address}</p>
          <span>{t.storeBanner.directions}</span>
        </div>
      </a>
    </Section>
  );
}

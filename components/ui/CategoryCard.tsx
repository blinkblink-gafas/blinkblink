import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Category } from "@/types/category";
import { siteImages } from "@/lib/images";
import { cn } from "@/lib/utils";

export interface CategoryCardProps {
  category: Category;
  className?: string;
}

const backgroundClasses = {
  primary: "bg-primary text-ink",
  secondary: "bg-accent-pink text-white",
  accentBlue: "bg-accent-blue text-white",
} as const;

/**
 * Square color block in two parts: the cut-out frame photo centered in the
 * space above, and the collection name and arrow along the bottom.
 */
export default function CategoryCard({ category, className }: CategoryCardProps) {
  const image = siteImages.categories[category.image];

  return (
    <Link
      href={`/category/${category.slug}`}
      className={cn(
        "group relative flex aspect-square w-[78vw] shrink-0 snap-start flex-col overflow-hidden p-5 sm:w-auto md:p-6",
        backgroundClasses[category.bgColor],
        className
      )}
    >
      {/* Photo area: takes all the space above the text; the frame sits in its middle. */}
      <div className="relative min-h-0 flex-1">
        <Image
          src={image.url}
          alt={image.alt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 80vw"
          className="object-contain object-center px-[8%] py-[6%] photo-cutout transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="relative mt-3 flex items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-[44px] font-extrabold uppercase leading-[0.9] sm:text-[32px] lg:text-[48px]">{category.name}</h3>
          <p className="mt-1 text-small font-semibold">{category.description}</p>
        </div>
        <ArrowRight aria-hidden="true" size={26} strokeWidth={2} className="mb-1 shrink-0 transition-transform group-hover:translate-x-1" />
      </div>
    </Link>
  );
}

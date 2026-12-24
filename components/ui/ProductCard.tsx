import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import type { Product } from "@/types/product";
import { useAppDispatch } from "@/store/hooks";
import { addToCart } from "@/store/slices/cartSlice";
import { getModelVariants } from "@/lib/catalog";
import { getColorSwatch } from "@/lib/colors";
import { productHref } from "@/lib/models";
import { cn, discountPercent, formatPrice } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import WishlistButton from "@/components/ui/WishlistButton";
import { formatTranslation, useTranslation } from "@/lib/i18n";

export interface ProductCardProps {
  /** The color shown first; the card offers every color of its model. */
  product: Product;
  className?: string;
  /** Load the image eagerly — for cards visible on first paint. */
  priority?: boolean;
}

/** Color thumbnails shown under the photo before "+N": fewer on phones, where cards are narrow. */
const MAX_COLOR_THUMBS = 5;
const MAX_COLOR_THUMBS_PHONE = 3;

/**
 * One card per model. Under the photo are small photos of each color of the
 * model: hovering (or tapping) one shows that color on the card, and the card
 * links to the model page with that color selected.
 *
 * Product tile: white card with the frame photo, a status badge, wishlist and
 * quick-add buttons, color dots, then name + color on the left and price on
 * the right. The whole card links to the product page; the two buttons sit
 * above that link (z-20) so they stay independently clickable.
 */
export default function ProductCard({ product: initial, className, priority = false }: ProductCardProps) {
  const dispatch = useAppDispatch();
  const t = useTranslation();
  const variants = getModelVariants(initial);
  const [product, setProduct] = useState(initial);
  const extraColors = variants.length - MAX_COLOR_THUMBS;
  const extraColorsPhone = variants.length - MAX_COLOR_THUMBS_PHONE;
  const primaryImage = product.images[0];
  const discount = discountPercent(product.price, product.mrp);
  const firstBadge = product.badges?.find((badge) => badge !== "Sale");
  const colorName = product.colors[0];

  const handleAddToCart = () => {
    dispatch(
      addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: primaryImage?.url ?? "",
        color: colorName,
        quantity: 1,
      })
    );
  };

  return (
    <article className={cn("group relative flex flex-col bg-white p-3 sm:p-4", className)}>
      <Link href={productHref(product)} aria-label={`${product.name}, ${colorName ?? ""} / ${product.lensColors[0] ?? ""}`} className="absolute inset-0 z-10" />

      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={primaryImage.alt}
            fill
            priority={priority}
            className={cn(
              "object-contain px-1 pb-1 pt-9 transition-transform duration-500 group-hover:scale-105",
              !product.inStock && "opacity-50"
            )}
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-small text-text-secondary">{t.common.noImage}</div>
        )}

        <div className="absolute left-0 top-0">
          {!product.inStock ? (
            <span className="inline-flex bg-ink px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-white">
              {t.common.soldOut}
            </span>
          ) : discount !== null ? (
            <Badge discountPercent={discount} />
          ) : (
            firstBadge && <Badge label={firstBadge} />
          )}
        </div>

        <div className="absolute -right-2 -top-2 z-20 flex">
          <WishlistButton productId={product.id} className="h-10 w-10" />
          {product.inStock && (
            <button
              type="button"
              onClick={handleAddToCart}
              aria-label={formatTranslation(t.common.quickAdd, { name: product.name })}
              className="flex h-10 w-10 items-center justify-center text-ink transition-opacity hover:opacity-60"
            >
              <ShoppingBag size={18} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {variants.length > 1 ? (
        <div className="relative z-20 mt-2 flex items-center justify-center gap-1" role="group" aria-label={formatTranslation(t.productPage.colorCount, { count: variants.length })}>
          {variants.slice(0, MAX_COLOR_THUMBS).map((variant, index) => {
            const thumb = variant.images[0];
            const isShown = variant.id === product.id;
            return (
              <button
                key={variant.id}
                type="button"
                onMouseEnter={() => setProduct(variant)}
                onFocus={() => setProduct(variant)}
                onClick={() => setProduct(variant)}
                aria-label={formatTranslation(t.productPage.colorOption, { frame: variant.colors[0] ?? "", lens: variant.lensColors[0] ?? "" })}
                aria-pressed={isShown}
                className={cn(
                  "relative h-6 w-8 shrink-0 bg-white ring-1 ring-inset transition sm:h-8 sm:w-11",
                  index >= MAX_COLOR_THUMBS_PHONE && "hidden sm:block",
                  isShown ? "ring-ink" : "ring-ink/10 hover:ring-ink/40"
                )}
              >
                {thumb && <Image src={thumb.url} alt="" fill sizes="44px" className="object-contain p-0.5" />}
              </button>
            );
          })}
          {extraColorsPhone > 0 && (
            <Link href={productHref(product)} className="px-1 text-[11px] font-semibold text-text-secondary hover:text-ink sm:hidden">
              +{extraColorsPhone}
            </Link>
          )}
          {extraColors > 0 && (
            <Link href={productHref(product)} className="hidden px-1 text-[11px] font-semibold text-text-secondary hover:text-ink sm:inline">
              +{extraColors}
            </Link>
          )}
        </div>
      ) : (
        colorName && (
          <div className="mt-2 flex justify-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full ring-1 ring-ink/15" style={{ backgroundColor: getColorSwatch(colorName) }} />
          </div>
        )
      )}

      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-bold uppercase leading-none text-text-primary sm:text-[22px]">
            {product.name}
          </h3>
          {colorName && (
            <p className="mt-1 text-[11px] uppercase leading-snug tracking-[0.04em] text-text-secondary">
              {colorName}
              {product.lensColors[0] && ` / ${product.lensColors[0]}`}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          {discount !== null && product.mrp && (
            <p className="text-[11px] text-text-secondary line-through">{formatPrice(product.mrp, product.currency)}</p>
          )}
          <p
            className={cn(
              "font-display text-xl font-bold leading-none sm:text-[22px]",
              discount !== null ? "text-accent-pink" : "text-text-primary"
            )}
          >
            {formatPrice(product.price, product.currency)}
          </p>
        </div>
      </div>
    </article>
  );
}

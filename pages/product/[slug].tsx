import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/router";
import type { GetStaticPaths, GetStaticProps, NextPage } from "next";
import { Minus, Plus, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import Seo from "@/components/layout/Seo";
import ProductAccordion from "@/components/sections/ProductAccordion";
import ProductCarousel from "@/components/sections/ProductCarousel";
import ProductGallery from "@/components/sections/ProductGallery";
import Badge from "@/components/ui/Badge";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import ColorOptions from "@/components/ui/ColorOptions";
import Rating from "@/components/ui/Rating";
import Section from "@/components/ui/Section";
import WishlistButton from "@/components/ui/WishlistButton";
import { getModel, getProduct, listModelSlugs, listProducts } from "@/lib/catalog";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { colorSlug, modelSlug, onePerModel, productHref } from "@/lib/models";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import { storeConfig } from "@/lib/storeConfig";
import { cn, discountPercent, formatPrice } from "@/lib/utils";
import { useAppDispatch } from "@/store/hooks";
import { addToCart } from "@/store/slices/cartSlice";
import type { Product, ProductCategory } from "@/types/product";
import { applyStock } from "@/lib/orders";
import { getStockMap } from "@/lib/server/stock";

interface ProductPageProps {
  /** Every color of the model; the first is shown until a color is picked. */
  variants: Product[];
  related: Product[];
}

/** The color block behind the second gallery tile — matches the collection's color. */
const collectionBlock: Record<ProductCategory, string> = {
  men: "bg-accent-blue",
  women: "bg-accent-pink",
  classic: "bg-primary",
};

function ProductDetail({ variants, related }: ProductPageProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const t = useTranslation();

  // The selected color lives in the URL (?color=honey-blue) so it can be shared.
  const colorParam = typeof router.query.color === "string" ? router.query.color : undefined;
  const product = variants.find((variant) => colorSlug(variant) === colorParam) ?? variants[0]!;
  const selectColor = (variant: Product) => {
    void router.replace({ pathname: router.pathname, query: { slug: modelSlug(variant), color: colorSlug(variant) } }, undefined, {
      shallow: true,
      scroll: false,
    });
  };

  const [quantity, setQuantity] = useState(1);

  const mainImage = product.images[0];
  const discount = discountPercent(product.price, product.mrp);
  const shippingAmount = formatPrice(storeConfig.freeShippingThreshold);

  const addSelectionToCart = () => {
    dispatch(
      addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: mainImage?.url ?? "",
        color: product.colors[0],
        quantity,
      })
    );
  };

  const handleBuyNow = () => {
    addSelectionToCart();
    void router.push("/checkout");
  };

  const trustItems = [
    { icon: Truck, text: t.productPage.trust.freeDelivery },
    { icon: RotateCcw, text: t.productPage.trust.easyReturns },
    { icon: ShieldCheck, text: t.productPage.trust.secureCheckout },
  ];

  return (
    <>
      <Seo
        title={formatTranslation(t.pages.product.title, {
          name: product.name,
          shape: t.shapes[product.shape],
          shapeEs: t.pages.product.shapesEs[product.shape],
        })}
        description={formatTranslation(t.pages.product.description, {
          name: product.name,
          shapeLower: t.shapes[product.shape].toLowerCase(),
          shapeEsLower: t.pages.product.shapesEs[product.shape].toLowerCase(),
          color: product.colors.join(" / ").toLowerCase(),
          lens: product.lensColors.join(" / ").toLowerCase(),
          description: product.description ?? "",
        })
          .replace(/\s+/g, " ")
          .trim()}
        image={mainImage?.url}
        type="product"
        jsonLd={[
          productJsonLd(product, t.common.brandName),
          breadcrumbJsonLd([
            { name: t.common.home, path: "/" },
            { name: t.categories[product.category], path: `/category/${product.category}` },
            { name: product.name, path: `/product/${modelSlug(product)}` },
          ]),
        ]}
      />

      <Section className="pt-4 md:pt-5 lg:pt-5">
        <Breadcrumbs
          label={t.categoryPage.breadcrumb}
          items={[
            { label: t.common.home, href: "/" },
            { label: t.categories[product.category], href: `/category/${product.category}` },
            { label: product.name },
          ]}
        />

        <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
          <ProductGallery
            key={product.id}
            images={product.images}
            blockClassName={collectionBlock[product.category]}
            badge={discount !== null ? <Badge discountPercent={discount} className="absolute left-0 top-0 px-2.5 py-1.5 text-xs" /> : undefined}
          />

          {/* Buy panel */}
          <div className="lg:sticky lg:top-40 lg:self-start">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-[48px] font-extrabold uppercase leading-[0.88] text-text-primary sm:text-[56px]">{product.name}</h1>
                <p className="mt-2 font-display text-xl italic lowercase text-text-secondary">
                  {product.colors[0]} {product.lensColors[0]}
                </p>
              </div>
              <div className="text-right">
                {discount !== null && product.mrp && (
                  <p className="text-small text-text-secondary line-through">{formatPrice(product.mrp, product.currency)}</p>
                )}
                <p className={cn("font-display text-[36px] font-bold leading-none", discount !== null ? "text-accent-pink" : "text-text-primary")}>
                  {formatPrice(product.price, product.currency)}
                </p>
              </div>
            </div>

            {discount !== null && product.mrp && (
              <p className="mt-2 text-right text-xs font-semibold text-accent-pink">
                {formatTranslation(t.productPage.youSave, {
                  amount: formatPrice(product.mrp - product.price, product.currency),
                  percent: discount,
                })}
              </p>
            )}

            {product.reviewCount > 0 && (
              <Rating
                rating={product.rating}
                reviewCount={product.reviewCount}
                countLabel={formatTranslation(t.productPage.reviewsLabel, { count: product.reviewCount })}
                className="mt-3"
              />
            )}

            {/* Colors of this model */}
            <div className="mt-6">
              <ColorOptions variants={variants} selectedId={product.id} onSelect={selectColor} />
            </div>

            {/* Quantity + actions */}
            <div className="mt-6 flex gap-2">
              <div className="flex items-center ring-1 ring-inset ring-ink/20" role="group" aria-label={t.productPage.quantityLabel}>
                <button
                  type="button"
                  aria-label={t.productPage.decreaseQuantity}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="grid h-12 w-10 place-items-center disabled:opacity-30"
                >
                  <Minus size={16} />
                </button>
                <span className="w-6 text-center font-semibold" aria-live="polite">
                  {quantity}
                </span>
                <button type="button" aria-label={t.productPage.increaseQuantity} onClick={() => setQuantity((q) => q + 1)} className="grid h-12 w-10 place-items-center">
                  <Plus size={16} />
                </button>
              </div>
              <Button size="lg" onClick={addSelectionToCart} disabled={!product.inStock} className="flex-1">
                {product.inStock ? t.common.addToCart : t.common.outOfStock}
              </Button>
              <WishlistButton productId={product.id} size={20} className="h-12 w-12 shrink-0 ring-1 ring-inset ring-ink/20" />
            </div>
            {product.inStock && (
              <Button size="lg" variant="secondary" onClick={handleBuyNow} className="mt-2 w-full">
                {t.common.buyNow}
              </Button>
            )}

            <ul className="mt-6 grid grid-cols-3 gap-3 border-y border-ink/15 py-4">
              {trustItems.map(({ icon: Icon, text }) => (
                <li key={text.title} className="flex flex-col items-center gap-1.5 text-center">
                  <Icon size={22} strokeWidth={1.5} aria-hidden="true" className="text-ink" />
                  <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.04em] text-text-primary">{text.title}</p>
                  <p className="text-[11px] leading-tight text-text-secondary">
                    {formatTranslation(text.subtitle, { amount: shippingAmount, days: storeConfig.returnDays })}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <ProductAccordion product={product} />
            </div>
          </div>
        </div>
      </Section>

      <ProductCarousel id="related-heading" products={related} heading={t.productPage.relatedHeading} />
    </>
  );
}

/**
 * Keyed by model so quantity resets when moving to another model (e.g. via
 * "You may also like") but not when switching color. Next reuses the page
 * component across same-route navigations.
 */
const ProductPage: NextPage<ProductPageProps> = (props) => <ProductDetail key={modelSlug(props.variants[0]!)} {...props} />;

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: listModelSlugs().map((slug) => ({ params: { slug } })),
  // Products added after the build are rendered on first request, then cached.
  fallback: "blocking",
});

/** Live stock for sold-out labels; a database hiccup must not break the page (the sheet's values are used). */
async function loadStock(): Promise<Map<string, number | null> | null> {
  try {
    return await getStockMap();
  } catch (error) {
    console.error("[product] stock unavailable:", error);
    return null;
  }
}

export const getStaticProps: GetStaticProps<ProductPageProps> = async ({ params }) => {
  const slug = String(params?.slug);
  const variants = getModel(slug);

  if (variants.length === 0) {
    // An old one-color address (/product/soho-honey-blue) → the model page with that color.
    const product = getProduct(slug);
    if (product) return { redirect: { destination: productHref(product), permanent: true } };
    return { notFound: true, revalidate: 60 };
  }

  const first = variants[0]!;
  const liveVariants = applyStock(variants, await loadStock());
  const related = onePerModel(listProducts({ category: first.category }))
    .filter((candidate) => modelSlug(candidate) !== slug)
    .slice(0, 8);

  return {
    props: { variants: liveVariants, related },
    revalidate: 60,
  };
};

export default ProductPage;

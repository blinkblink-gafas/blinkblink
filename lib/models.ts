import type { Product } from "@/types/product";

/**
 * A model is one frame design; each of its colors is a `Product`. Cards,
 * pages and URLs are per model (`/product/soho`), while the cart, wishlist
 * and filters work per color. Products without a `model` are a model of
 * their own with a single color.
 */

/** The model a color belongs to, e.g. "soho" for "soho-honey-blue". */
export function modelSlug(product: Product): string {
  return product.model ?? product.slug;
}

/** The color part of the slug, e.g. "honey-blue" for "soho-honey-blue". */
export function colorSlug(product: Product): string {
  const model = modelSlug(product);
  return product.slug.startsWith(`${model}-`) ? product.slug.slice(model.length + 1) : product.slug;
}

/** Link to the model page with this color selected. */
export function productHref(product: Product): string {
  return product.model ? `/product/${product.model}?color=${colorSlug(product)}` : `/product/${product.slug}`;
}

/** Keeps the first color of each model, in order. Used for listings and carousels. */
export function onePerModel(products: Product[]): Product[] {
  const seen = new Set<string>();
  return products.filter((product) => {
    const key = modelSlug(product);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

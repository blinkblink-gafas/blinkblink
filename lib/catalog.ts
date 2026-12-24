import { mockProducts } from "@/lib/mockData";
import { realProducts } from "@/lib/realCatalog";
import { modelSlug, onePerModel } from "@/lib/models";
import type { Product, ProductCategory } from "@/types/product";

/**
 * Server-side catalog access. Pages (getStaticProps/getStaticPaths) and the
 * `/api/*` routes both read through here, so swapping the mock catalog for a
 * real backend only touches this file.
 */

/** Real products (from data/products.csv) first, then the mock catalog. */
export const allProducts: Product[] = [...realProducts, ...mockProducts];

export const PRODUCT_CATEGORIES: ProductCategory[] = ["men", "women", "classic"];

/** Category slugs that have a listing page: every real category plus "all". */
export const CATEGORY_SLUGS: string[] = ["all", ...PRODUCT_CATEGORIES];

export function isProductCategory(value: string): value is ProductCategory {
  return (PRODUCT_CATEGORIES as string[]).includes(value);
}

export interface ProductQuery {
  category?: string;
  q?: string;
}

export function listProducts({ category, q }: ProductQuery = {}): Product[] {
  let products = allProducts;

  if (category && category !== "all") {
    products = products.filter((product) => product.category === category);
  }

  const query = q?.trim().toLowerCase();
  if (query) {
    const terms = query.split(/\s+/);
    products = products.filter((product) => {
      const haystack = [product.name, product.category, product.shape, product.description ?? "", ...product.colors, ...product.lensColors]
        .join(" ")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }

  return products;
}

/**
 * Products that can actually be bought: the real catalog only. Mock products
 * are browsable demo data and the checkout refuses them.
 */
export function getSellableProducts(): Product[] {
  return realProducts;
}

export function getProduct(slug: string): Product | undefined {
  return allProducts.find((product) => product.slug === slug);
}

/** Every color of a model, in catalog order; empty if there is no such model. */
export function getModel(slug: string): Product[] {
  return allProducts.filter((product) => modelSlug(product) === slug);
}

/** Every color of the product's model, the product itself included. */
export function getModelVariants(product: Product): Product[] {
  return getModel(modelSlug(product));
}

/** One slug per model: the product page URLs. */
export function listModelSlugs(): string[] {
  return [...new Set(allProducts.map(modelSlug))];
}

export function listProductSlugs(): string[] {
  return allProducts.map((product) => product.slug);
}

export function getFeaturedProducts(limit = 4): Product[] {
  const featured = allProducts.filter((product) => product.badges?.includes("Bestseller"));
  const rest = allProducts.filter((product) => !featured.includes(product));
  return onePerModel([...featured, ...rest]).slice(0, limit);
}

/** "New"-badged products first, then the rest of the catalog from newest-added (end of the list). */
export function getNewProducts(limit = 4): Product[] {
  const fresh = allProducts.filter((product) => product.badges?.includes("New"));
  const rest = [...allProducts].reverse().filter((product) => !fresh.includes(product));
  return onePerModel([...fresh, ...rest]).slice(0, limit);
}

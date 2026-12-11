import generated from "../data/catalog.generated.json";
import type { FrameShape, ImageView, Product, ProductCategory } from "@/types/product";

/**
 * The real catalog: blink blink's own frames, one product per color.
 *
 * Don't edit `data/catalog.generated.json` by hand. Edit `data/products.csv`
 * and the photos in `public/images/products/<model>/`, then run `yarn photos`,
 * which regenerates it (see README → "Product photos").
 */
interface GeneratedProduct {
  slug: string;
  model: string;
  name: string;
  category: string;
  shape: string;
  price: number;
  frame: string;
  lens: string;
  stock: number | null;
  images: { url: string; view: string; alt: string }[];
}

export const realProducts: Product[] = (generated as GeneratedProduct[]).map((item) => ({
  id: item.slug,
  slug: item.slug,
  name: item.name,
  model: item.model,
  category: item.category as ProductCategory,
  price: item.price,
  currency: "EUR",
  // No reviews yet: pages hide the rating while reviewCount is 0.
  rating: 0,
  reviewCount: 0,
  images: item.images.map(({ url, view, alt }) => ({ url, alt, view: view as ImageView })),
  colors: [item.frame],
  lensColors: [item.lens],
  shape: item.shape as FrameShape,
  features: [],
  badges: ["New"],
  // Blank stock in the sheet means "in stock" until real numbers are filled in.
  inStock: item.stock === null || item.stock > 0,
}));

import { storeConfig } from "@/lib/storeConfig";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types/product";
import type { OrderLine } from "@/types/order";

/**
 * Order pricing shared by the checkout API and the checkout page. The server
 * always re-prices from the catalog: the cart's prices are only for display,
 * so nobody can change what they pay by editing their browser storage.
 */

export interface CheckoutRequestItem {
  productId: string;
  quantity: number;
}

/** Euros to whole cents, avoiding float drift (3.95 → 395). */
export function toCents(euros: number): number {
  return Math.round(euros * 100);
}

/** Shipping for a subtotal: free at or above the threshold, flat price below it. */
export function shippingCentsFor(subtotalCents: number): number {
  if (subtotalCents <= 0) return 0;
  return subtotalCents >= toCents(storeConfig.freeShippingThreshold) ? 0 : toCents(storeConfig.shippingPrice);
}

/**
 * Validates a checkout request body: `{ items: [{ productId, quantity }] }`.
 * Merges repeated products and rejects bad quantities or too many lines.
 * Returns null when the body is unusable.
 */
export function parseCheckoutItems(body: unknown): CheckoutRequestItem[] | null {
  if (!body || typeof body !== "object" || !Array.isArray((body as { items?: unknown }).items)) return null;
  const merged = new Map<string, number>();

  for (const raw of (body as { items: unknown[] }).items) {
    if (!raw || typeof raw !== "object") return null;
    const { productId, quantity } = raw as { productId?: unknown; quantity?: unknown };
    if (typeof productId !== "string" || !productId || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) {
      return null;
    }
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }

  const items = [...merged].map(([productId, quantity]) => ({ productId, quantity }));
  if (items.length === 0 || items.length > storeConfig.maxCartLines) return null;
  if (items.some((item) => item.quantity > storeConfig.maxQuantityPerItem)) return null;
  return items;
}

export type PricedCheckout =
  | { ok: true; lines: (OrderLine & { image: string | undefined })[]; subtotalCents: number; shippingCents: number; totalCents: number }
  | { ok: false; error: "unknown_product" | "out_of_stock"; sku: string };

/**
 * Prices a cart against the sellable products. `stock` maps SKU → units left
 * (null = not counted yet, treated as available); pass null when there is no
 * stock database, in which case the product's own `inStock` decides.
 */
export function priceCheckout(
  items: CheckoutRequestItem[],
  products: Product[],
  stock: Map<string, number | null> | null
): PricedCheckout {
  const lines: (OrderLine & { image: string | undefined })[] = [];

  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return { ok: false, error: "unknown_product", sku: item.productId };

    const left = stock ? stock.get(product.id) : undefined;
    const available = stock ? left === undefined || left === null || left >= item.quantity : product.inStock;
    if (!available) return { ok: false, error: "out_of_stock", sku: product.id };

    lines.push({
      sku: product.id,
      name: product.name,
      frame: product.colors[0] ?? "",
      lens: product.lensColors[0] ?? "",
      quantity: item.quantity,
      unitCents: toCents(product.price),
      image: product.images[0]?.url,
    });
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  const shippingCents = shippingCentsFor(subtotalCents);
  return { ok: true, lines, subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents };
}

/**
 * Marks products sold out from live stock counts (0 left). Uncounted colors
 * keep the sheet's value; without a stock database nothing changes.
 */
export function applyStock(products: Product[], stock: Map<string, number | null> | null): Product[] {
  if (!stock) return products;
  return products.map((product) => {
    const left = stock.get(product.id);
    return left === undefined || left === null ? product : { ...product, inStock: left > 0 };
  });
}

/** Customer-facing order reference, e.g. "BB-7K3QX9" (no 0/O or 1/I to misread). */
export function createOrderId(random: () => number = Math.random): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "";
  for (let i = 0; i < 6; i += 1) {
    id += alphabet[Math.floor(random() * alphabet.length)];
  }
  return `BB-${id}`;
}

/** "Cassis — Black / Grey": how a line is named on the payment page, emails and admin. */
export function lineLabel(line: Pick<OrderLine, "name" | "frame" | "lens">): string {
  const color = [line.frame, line.lens].filter(Boolean).join(" / ");
  return color ? `${line.name} — ${color}` : line.name;
}

/** Cents to a display price ("€3.95"), formatted like the rest of the site. */
export function formatCents(cents: number): string {
  return formatPrice(cents / 100);
}

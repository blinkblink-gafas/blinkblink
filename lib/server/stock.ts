import { getSql, isDatabaseConfigured } from "@/lib/server/db";

/**
 * Live stock counts. NULL means "not counted yet": the color stays sellable
 * and orders don't lower it, until a number is set on /admin/stock.
 */

/** Units left per SKU; null when there is no database (the sheet's inStock then decides). */
export async function getStockMap(): Promise<Map<string, number | null> | null> {
  if (!isDatabaseConfigured()) return null;
  const rows = (await getSql()`select sku, quantity from stock`) as { sku: string; quantity: number | null }[];
  return new Map(rows.map((row) => [row.sku, row.quantity]));
}

/** Sets (or clears, with null) the count for one SKU. */
export async function setStock(sku: string, quantity: number | null): Promise<void> {
  await getSql()`
    insert into stock (sku, quantity, updated_at) values (${sku}, ${quantity}, now())
    on conflict (sku) do update set quantity = excluded.quantity, updated_at = now()`;
}

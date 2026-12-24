import { getSql } from "@/lib/server/db";
import type { Order, OrderStatus } from "@/types/order";

/** Orders in the database. Amounts are cents; `lines` and `shipping` are JSON columns. */

interface OrderRow {
  id: string;
  stripe_session_id: string;
  status: OrderStatus;
  email: string;
  phone: string | null;
  shipping: Order["shipping"];
  lines: Order["lines"];
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  carrier: string | null;
  tracking_number: string | null;
  created_at: string | Date;
  shipped_at: string | Date | null;
}

function toIso(value: string | Date | null): string | null {
  if (value === null) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function fromRow(row: OrderRow): Order {
  return {
    id: row.id,
    stripeSessionId: row.stripe_session_id,
    status: row.status,
    email: row.email,
    phone: row.phone,
    shipping: row.shipping,
    lines: row.lines,
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    currency: row.currency,
    carrier: row.carrier,
    trackingNumber: row.tracking_number,
    createdAt: toIso(row.created_at) ?? "",
    shippedAt: toIso(row.shipped_at),
  };
}

/**
 * Saves a paid order and lowers stock in one statement, so both happen or
 * neither does. Returns false when the session was already saved: Stripe can
 * deliver the same event twice, and that must not lower stock twice.
 */
export async function saveOrderAndLowerStock(order: Omit<Order, "createdAt" | "shippedAt" | "carrier" | "trackingNumber" | "status">): Promise<boolean> {
  const rows = (await getSql()`
    with inserted as (
      insert into orders (id, stripe_session_id, email, phone, shipping, lines, subtotal_cents, shipping_cents, total_cents, currency)
      values (${order.id}, ${order.stripeSessionId}, ${order.email}, ${order.phone}, ${JSON.stringify(order.shipping)}::jsonb,
              ${JSON.stringify(order.lines)}::jsonb, ${order.subtotalCents}, ${order.shippingCents}, ${order.totalCents}, ${order.currency})
      on conflict (stripe_session_id) do nothing
      returning id
    ),
    lowered as (
      update stock set quantity = greatest(stock.quantity - sold.quantity, 0), updated_at = now()
      from jsonb_to_recordset(${JSON.stringify(order.lines)}::jsonb) as sold(sku text, quantity integer)
      where stock.sku = sold.sku and stock.quantity is not null and exists (select 1 from inserted)
      returning stock.sku
    )
    select (select id from inserted) as id, (select count(*) from lowered) as lowered`) as { id: string | null }[];
  return Boolean(rows[0]?.id);
}

export async function getOrder(id: string): Promise<Order | null> {
  const rows = (await getSql()`select * from orders where id = ${id}`) as OrderRow[];
  return rows[0] ? fromRow(rows[0]) : null;
}

/** Newest first, optionally one status only. */
export async function listOrders(status?: OrderStatus, limit = 200): Promise<Order[]> {
  const sql = getSql();
  const rows = (status
    ? await sql`select * from orders where status = ${status} order by created_at desc limit ${limit}`
    : await sql`select * from orders order by created_at desc limit ${limit}`) as OrderRow[];
  return rows.map(fromRow);
}

/** Marks a paid order shipped. Returns the updated order, or null if it wasn't waiting to ship. */
export async function markShipped(id: string, carrier: string, trackingNumber: string): Promise<Order | null> {
  const rows = (await getSql()`
    update orders set status = 'shipped', carrier = ${carrier}, tracking_number = ${trackingNumber}, shipped_at = now()
    where id = ${id} and status = 'paid'
    returning *`) as OrderRow[];
  return rows[0] ? fromRow(rows[0]) : null;
}

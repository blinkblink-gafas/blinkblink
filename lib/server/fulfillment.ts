import type Stripe from "stripe";
import { saveOrderAndLowerStock } from "@/lib/server/orderStore";
import { sendOrderEmails } from "@/lib/server/mailer";
import { getStripe } from "@/lib/server/stripe";
import type { Order, OrderLine, ShippingAddress } from "@/types/order";

/** Builds the order from a paid Checkout session and its line items. */
async function orderFromSession(session: Stripe.Checkout.Session): Promise<Omit<Order, "createdAt" | "shippedAt" | "carrier" | "trackingNumber" | "status">> {
  const items = await getStripe().checkout.sessions.listLineItems(session.id, { limit: 100, expand: ["data.price.product"] });

  const lines: OrderLine[] = items.data.map((item) => {
    const product = item.price?.product;
    const meta = product && typeof product === "object" && !("deleted" in product && product.deleted) ? (product as Stripe.Product).metadata : {};
    const quantity = item.quantity ?? 1;
    return {
      sku: meta.sku ?? item.description ?? "unknown",
      name: meta.name ?? item.description ?? "",
      frame: meta.frame ?? "",
      lens: meta.lens ?? "",
      quantity,
      unitCents: item.price?.unit_amount ?? Math.round(item.amount_subtotal / quantity),
    };
  });

  const details = session.collected_information?.shipping_details;
  const shipping: ShippingAddress | null = details
    ? {
        name: details.name,
        line1: details.address.line1 ?? "",
        line2: details.address.line2 ?? null,
        postalCode: details.address.postal_code ?? "",
        city: details.address.city ?? "",
        state: details.address.state ?? null,
        country: details.address.country ?? "",
      }
    : null;

  const totalCents = session.amount_total ?? 0;
  const shippingCents = session.shipping_cost?.amount_total ?? 0;

  return {
    id: session.metadata?.orderId || session.client_reference_id || session.id,
    stripeSessionId: session.id,
    email: session.customer_details?.email ?? "",
    phone: session.customer_details?.phone ?? null,
    shipping,
    lines,
    subtotalCents: session.amount_subtotal ?? totalCents - shippingCents,
    shippingCents,
    totalCents,
    currency: (session.currency ?? "eur").toUpperCase(),
  };
}

/**
 * Saves a paid session as an order, lowers stock and emails the customer.
 * Safe to call more than once for the same session (Stripe retries events):
 * only the first call saves and emails.
 */
export async function fulfillCheckoutSession(session: Stripe.Checkout.Session): Promise<void> {
  // Delayed methods (bank debits) arrive later as checkout.session.async_payment_succeeded.
  if (session.payment_status !== "paid") return;

  const order = await orderFromSession(session);
  const isNew = await saveOrderAndLowerStock(order);
  if (!isNew) return;

  const now = new Date().toISOString();
  await sendOrderEmails({ ...order, status: "paid", carrier: null, trackingNumber: null, createdAt: now, shippedAt: null });
}

import type { NextApiRequest, NextApiResponse } from "next";
import type Stripe from "stripe";
import { getSellableProducts } from "@/lib/catalog";
import { getTranslation } from "@/lib/i18n";
import { createOrderId, lineLabel, parseCheckoutItems, priceCheckout } from "@/lib/orders";
import { absoluteUrl } from "@/lib/site";
import { storeConfig } from "@/lib/storeConfig";
import { requestOrigin } from "@/lib/server/requestOrigin";
import { getStockMap } from "@/lib/server/stock";
import { getStripe } from "@/lib/server/stripe";
import type { CheckoutSessionResponse } from "@/types/order";

type AllowedCountry = Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry;

/** Stripe's minimum; the shopper gets 30 minutes on the payment page. */
const SESSION_MINUTES = 30;

/**
 * POST /api/checkout/session — body `{ items: [{ productId, quantity }] }`.
 * Re-prices the cart from the catalog, checks stock, and opens a Stripe
 * Checkout page. Returns its URL; the order itself is saved by the webhook
 * once Stripe confirms payment.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse<CheckoutSessionResponse>) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "invalid_cart" });
  }

  const items = parseCheckoutItems(req.body);
  if (!items) return res.status(400).json({ error: "invalid_cart" });

  try {
    const priced = priceCheckout(items, getSellableProducts(), await getStockMap());
    if (!priced.ok) return res.status(409).json({ error: priced.error, sku: priced.sku });

    const t = getTranslation().checkout;
    const orderId = createOrderId();
    const origin = requestOrigin(req);

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      client_reference_id: orderId,
      metadata: { orderId },
      payment_intent_data: { metadata: { orderId } },
      line_items: priced.lines.map((line) => ({
        quantity: line.quantity,
        price_data: {
          currency: storeConfig.currency.toLowerCase(),
          unit_amount: line.unitCents,
          product_data: {
            name: lineLabel(line),
            ...(line.image ? { images: [absoluteUrl(line.image)] } : {}),
            // The webhook rebuilds the order lines from these.
            metadata: { sku: line.sku, name: line.name, frame: line.frame, lens: line.lens },
          },
        },
      })),
      shipping_address_collection: { allowed_countries: [...storeConfig.shippingCountries] as AllowedCountry[] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: priced.shippingCents === 0 ? t.freeShippingName : t.shippingName,
            fixed_amount: { amount: priced.shippingCents, currency: storeConfig.currency.toLowerCase() },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      locale: "auto",
      expires_at: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout`,
    });

    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return res.status(200).json({ url: session.url });
  } catch (error) {
    console.error("[checkout] could not create session:", error);
    return res.status(500).json({ error: "server_error" });
  }
}

import Stripe from "stripe";

/** The Stripe client, created on first use from STRIPE_SECRET_KEY. Server-only. */
let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

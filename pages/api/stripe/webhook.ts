import type { NextApiRequest, NextApiResponse } from "next";
import type Stripe from "stripe";
import { fulfillCheckoutSession } from "@/lib/server/fulfillment";
import { getStripe } from "@/lib/server/stripe";

// Stripe signs the exact bytes it sent, so the body must stay unparsed.
export const config = { api: { bodyParser: false } };

async function readRawBody(req: NextApiRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks);
}

/**
 * POST /api/stripe/webhook — Stripe calls this when a payment completes.
 * Set the endpoint up in Stripe → Developers → Webhooks with the events
 * checkout.session.completed and checkout.session.async_payment_succeeded,
 * and put its signing secret in STRIPE_WEBHOOK_SECRET.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers["stripe-signature"];
  if (!secret || typeof signature !== "string") return res.status(400).send("Missing signature or secret");

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await readRawBody(req), signature, secret);
  } catch (error) {
    console.warn("[webhook] bad signature:", error instanceof Error ? error.message : error);
    return res.status(400).send("Invalid signature");
  }

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      await fulfillCheckoutSession(event.data.object);
    }
    return res.status(200).json({ received: true });
  } catch (error) {
    // A 500 makes Stripe retry later; saving is idempotent, so retries are safe.
    console.error(`[webhook] ${event.type} ${event.id} failed:`, error);
    return res.status(500).send("Fulfillment failed");
  }
}

import type { NextApiRequest, NextApiResponse } from "next";
import { isAdmin } from "@/lib/server/adminAuth";
import { formField, redirectTo } from "@/lib/server/formBody";
import { sendShippedEmail } from "@/lib/server/mailer";
import { markShipped } from "@/lib/server/orderStore";

/** POST /api/admin/ship — marks an order shipped and emails the tracking number. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  if (!isAdmin(req.cookies)) return redirectTo(res, "/admin/login");

  const orderId = formField(req, "orderId");
  const carrier = formField(req, "carrier");
  const trackingNumber = formField(req, "trackingNumber");
  if (!orderId || !carrier || !trackingNumber) return redirectTo(res, "/admin?notice=missingFields");

  const order = await markShipped(orderId, carrier.slice(0, 60), trackingNumber.slice(0, 80));
  if (!order) return redirectTo(res, "/admin?notice=notFound");

  try {
    await sendShippedEmail(order);
    return redirectTo(res, `/admin?notice=shipped&order=${encodeURIComponent(order.id)}`);
  } catch (error) {
    console.error(`[admin] shipped email for ${order.id} failed:`, error);
    return redirectTo(res, `/admin?notice=emailFailed&order=${encodeURIComponent(order.id)}`);
  }
}

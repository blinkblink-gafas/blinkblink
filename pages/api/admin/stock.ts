import type { NextApiRequest, NextApiResponse } from "next";
import { getSellableProducts } from "@/lib/catalog";
import { isAdmin } from "@/lib/server/adminAuth";
import { formField, redirectTo } from "@/lib/server/formBody";
import { setStock } from "@/lib/server/stock";

/** POST /api/admin/stock — sets one color's units left ("" = not counted). */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  if (!isAdmin(req.cookies)) return redirectTo(res, "/admin/login");

  const sku = formField(req, "sku");
  const raw = formField(req, "quantity");
  if (!getSellableProducts().some((product) => product.id === sku)) return redirectTo(res, "/admin/stock");

  const quantity = raw === "" ? null : Number(raw);
  if (quantity !== null && (!Number.isInteger(quantity) || quantity < 0 || quantity > 100000)) {
    return redirectTo(res, `/admin/stock?notice=invalid&sku=${encodeURIComponent(sku)}#${sku}`);
  }

  await setStock(sku, quantity);
  return redirectTo(res, `/admin/stock?notice=saved&sku=${encodeURIComponent(sku)}#${sku}`);
}

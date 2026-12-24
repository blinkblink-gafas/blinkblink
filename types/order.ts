/** One color in a paid order, priced when the customer went to pay. */
export interface OrderLine {
  /** The color's product id, e.g. "soho-honey-blue" (also its SKU). */
  sku: string;
  name: string;
  frame: string;
  lens: string;
  quantity: number;
  /** Unit price in cents, VAT included. */
  unitCents: number;
}

export type OrderStatus = "paid" | "shipped" | "cancelled";

export interface ShippingAddress {
  name: string;
  line1: string;
  line2: string | null;
  postalCode: string;
  city: string;
  state: string | null;
  country: string;
}

/** An order as stored in the database. Amounts are in cents. */
export interface Order {
  id: string;
  stripeSessionId: string;
  status: OrderStatus;
  email: string;
  phone: string | null;
  shipping: ShippingAddress | null;
  lines: OrderLine[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  currency: string;
  carrier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  shippedAt: string | null;
}

/** Reply from POST /api/checkout/session. */
export type CheckoutSessionResponse =
  | { url: string }
  | { error: "invalid_cart" | "unknown_product" | "out_of_stock" | "server_error"; sku?: string };

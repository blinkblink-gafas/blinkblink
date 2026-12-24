import { describe, expect, it } from "vitest";
import { orderConfirmationEmail, ownerNewOrderEmail, shippedEmail } from "@/lib/emails";
import type { Order } from "@/types/order";
import en from "../locales/en.json";

const order: Order = {
  id: "BB-7K3QX9",
  stripeSessionId: "cs_test_1",
  status: "paid",
  email: "customer@example.com",
  phone: null,
  shipping: { name: "Ana <script>", line1: "Calle Mayor 1", line2: null, postalCode: "28013", city: "Madrid", state: null, country: "ES" },
  lines: [{ sku: "soho-honey-blue", name: "Soho", frame: "Honey", lens: "Blue", quantity: 1, unitCents: 2500 }],
  subtotalCents: 2500,
  shippingCents: 395,
  totalCents: 2895,
  currency: "EUR",
  carrier: null,
  trackingNumber: null,
  createdAt: "2026-12-19T10:00:00.000Z",
  shippedAt: null,
};

describe("order emails", () => {
  it("confirms the order with lines, totals and address, escaping customer text", () => {
    const email = orderConfirmationEmail(order, en.emails, true);
    expect(email.subject).toBe("Your blink blink order BB-7K3QX9");
    expect(email.text).toContain("Soho — Honey / Blue × 1");
    expect(email.text).toContain("Calle Mayor 1");
    expect(email.text).toContain(en.emails.questions);
    expect(email.html).toContain("Ana &lt;script&gt;");
    expect(email.html).not.toContain("<script>");
  });

  it("leaves out the reply line when there is no reply-to inbox, and shows free shipping", () => {
    const email = orderConfirmationEmail({ ...order, shippingCents: 0, totalCents: 2500 }, en.emails, false);
    expect(email.text).not.toContain(en.emails.questions);
    expect(email.text).toContain(`${en.emails.shipping}: ${en.emails.free}`);
  });

  it("includes the tracking number when shipped", () => {
    const email = shippedEmail({ ...order, status: "shipped", carrier: "Correos", trackingNumber: "PQ123" }, en.emails, false);
    expect(email.subject).toContain("is on its way");
    expect(email.text).toContain("Tracking: Correos PQ123");
  });

  it("gives the owner the order total in the subject", () => {
    expect(ownerNewOrderEmail(order, en.emails).subject).toMatch(/^New order BB-7K3QX9: €28\.95$/);
  });
});

import { formatTranslation } from "@/lib/i18n";
import { formatCents, lineLabel } from "@/lib/orders";
import type { LocaleStrings } from "@/types/locales";
import type { Order } from "@/types/order";

/**
 * Order emails as plain data (subject, HTML, text), so they can be tested
 * without sending anything. lib/server/mailer.ts does the sending.
 */
export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

type EmailStrings = LocaleStrings["emails"];

// Emails can't use the site's CSS variables, so the brand colors are repeated here (styles/globals.css).
const BRAND_YELLOW = "#f7e420";
const INK = "#111111";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

function addressLines(order: Order): string[] {
  const a = order.shipping;
  if (!a) return [];
  return [a.name, a.line1, a.line2, `${a.postalCode} ${a.city}`, a.state, a.country].filter((line): line is string => Boolean(line));
}

function summary(order: Order, s: EmailStrings): { html: string; text: string } {
  const rows = order.lines.map((line) => ({
    label: `${lineLabel(line)} × ${line.quantity}`,
    amount: formatCents(line.unitCents * line.quantity),
  }));
  const shipping = order.shippingCents === 0 ? s.free : formatCents(order.shippingCents);
  const totals = [
    { label: s.subtotal, amount: formatCents(order.subtotalCents) },
    { label: s.shipping, amount: shipping },
  ];
  const total = { label: s.total, amount: formatCents(order.totalCents) };

  const row = (label: string, amount: string, bold = false) =>
    `<tr><td style="padding:6px 0;${bold ? "font-weight:700;" : ""}">${escapeHtml(label)}</td><td style="padding:6px 0;text-align:right;${bold ? "font-weight:700;" : ""}">${escapeHtml(amount)}</td></tr>`;

  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;">
${rows.map((r) => row(r.label, r.amount)).join("\n")}
<tr><td colspan="2" style="border-top:1px solid #e5e5e5;padding-top:6px;"></td></tr>
${totals.map((r) => row(r.label, r.amount)).join("\n")}
${row(total.label, total.amount, true)}
</table>`;

  const text = [...rows, ...totals, total].map((r) => `${r.label}: ${r.amount}`).join("\n");
  return { html, text };
}

function layout(heading: string, bodyHtml: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f6f6f6;font-family:Helvetica,Arial,sans-serif;color:${INK};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
<tr><td style="background:${BRAND_YELLOW};padding:20px 28px;font-size:22px;font-weight:900;letter-spacing:-0.02em;">blink blink</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 12px;font-size:24px;">${escapeHtml(heading)}</h1>
${bodyHtml}
</td></tr></table></td></tr></table></body></html>`;
}

function paragraph(text: string): string {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.5;">${escapeHtml(text)}</p>`;
}

/** Sent to the customer when payment succeeds. */
export function orderConfirmationEmail(order: Order, s: EmailStrings, hasReplyTo: boolean): EmailContent {
  const values = { orderId: order.id };
  const intro = formatTranslation(s.orderIntro, values);
  const table = summary(order, s);
  const address = addressLines(order);

  const html = layout(
    s.orderHeading,
    [
      paragraph(intro),
      table.html,
      address.length ? `<h2 style="margin:24px 0 8px;font-size:16px;">${escapeHtml(s.shipTo)}</h2>${paragraph(address.join(", "))}` : "",
      hasReplyTo ? paragraph(s.questions) : "",
    ].join("\n")
  );

  const text = [s.orderHeading, "", intro, "", table.text, "", ...(address.length ? [`${s.shipTo}:`, ...address, ""] : []), hasReplyTo ? s.questions : ""]
    .join("\n")
    .trim();

  return { subject: formatTranslation(s.orderSubject, values), html, text };
}

/** Sent to the customer when the order is marked shipped on /admin. */
export function shippedEmail(order: Order, s: EmailStrings, hasReplyTo: boolean): EmailContent {
  const values = { orderId: order.id };
  const intro = formatTranslation(s.shippedIntro, values);
  const tracking = order.trackingNumber
    ? formatTranslation(s.tracking, { carrier: order.carrier ?? "", trackingNumber: order.trackingNumber }).replace(/\s+/g, " ")
    : "";

  const html = layout(s.shippedHeading, [paragraph(intro), tracking ? paragraph(tracking) : "", hasReplyTo ? paragraph(s.questions) : ""].join("\n"));
  const text = [s.shippedHeading, "", intro, tracking, hasReplyTo ? s.questions : ""].filter((line, i) => i < 2 || line).join("\n").trim();

  return { subject: formatTranslation(s.shippedSubject, values), html, text };
}

/** A short heads-up to the shop owner about a new order. */
export function ownerNewOrderEmail(order: Order, s: EmailStrings): EmailContent {
  const table = summary(order, s);
  const address = addressLines(order);
  const subject = formatTranslation(s.ownerSubject, { orderId: order.id, total: formatCents(order.totalCents) });
  const contact = [order.email, order.phone].filter(Boolean).join(" · ");
  return {
    subject,
    html: layout(subject, [paragraph(contact), table.html, paragraph(address.join(", "))].join("\n")),
    text: [subject, contact, "", table.text, "", ...address].join("\n"),
  };
}

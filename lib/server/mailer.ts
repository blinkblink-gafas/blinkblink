import { getTranslation } from "@/lib/i18n";
import { orderConfirmationEmail, ownerNewOrderEmail, shippedEmail, type EmailContent } from "@/lib/emails";
import type { Order } from "@/types/order";

/**
 * Sends order emails through Resend (https://resend.com), using its HTTP API
 * directly. Without RESEND_API_KEY emails are skipped with a log line, so
 * checkout still works while email is being set up.
 *
 * EMAIL_FROM       sender, default "blink blink <pedidos@blinkblink.es>"
 * EMAIL_REPLY_TO   optional inbox for customer replies
 * ORDER_NOTIFY_EMAIL optional address that gets a copy of every new order
 */
const DEFAULT_FROM = "blink blink <pedidos@blinkblink.es>";

async function send(to: string, content: EmailContent): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[mailer] RESEND_API_KEY not set; skipped "${content.subject}"`);
    return;
  }

  const replyTo = process.env.EMAIL_REPLY_TO;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || DEFAULT_FROM,
      to: [to],
      subject: content.subject,
      html: content.html,
      text: content.text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
  }
}

/** Customer confirmation plus the optional owner copy. Failures are logged, never thrown: the order is already paid and saved. */
export async function sendOrderEmails(order: Order): Promise<void> {
  const strings = getTranslation().emails;
  const hasReplyTo = Boolean(process.env.EMAIL_REPLY_TO);
  const owner = process.env.ORDER_NOTIFY_EMAIL;

  const jobs = [send(order.email, orderConfirmationEmail(order, strings, hasReplyTo))];
  if (owner) jobs.push(send(owner, ownerNewOrderEmail(order, strings)));

  for (const result of await Promise.allSettled(jobs)) {
    if (result.status === "rejected") console.error(`[mailer] order ${order.id}:`, result.reason);
  }
}

/** "Your order is on its way". Throws so the admin page can say the email failed. */
export async function sendShippedEmail(order: Order): Promise<void> {
  await send(order.email, shippedEmail(order, getTranslation().emails, Boolean(process.env.EMAIL_REPLY_TO)));
}

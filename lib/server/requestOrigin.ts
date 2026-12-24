import type { IncomingMessage } from "node:http";
import { SITE_URL } from "@/lib/site";

/**
 * The site address the shopper is on (production, a Vercel preview or
 * localhost), so Stripe sends them back to the same place after paying.
 */
export function requestOrigin(req: IncomingMessage): string {
  const host = req.headers["x-forwarded-host"] ?? req.headers.host;
  const proto = req.headers["x-forwarded-proto"] ?? (host?.toString().startsWith("localhost") ? "http" : "https");
  if (!host) return SITE_URL;
  return `${String(proto).split(",")[0]}://${String(host).split(",")[0]}`;
}

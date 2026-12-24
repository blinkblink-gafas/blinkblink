import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Password login for /admin. The cookie holds an HMAC of a fixed label keyed
 * by ADMIN_PASSWORD: it can't be forged without the password, and changing
 * the password signs everyone out.
 */
export const ADMIN_COOKIE = "bb_admin";
const WEEK_SECONDS = 60 * 60 * 24 * 7;

export function adminToken(password: string): string {
  return createHmac("sha256", password).update("blinkblink-admin-v1").digest("hex");
}

function sameToken(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** True when `input` is the admin password; always false if no password is configured. */
export function passwordMatches(input: string, password: string | undefined): boolean {
  if (!password) return false;
  return sameToken(adminToken(input), adminToken(password));
}

/** True when the request's cookie proves an admin login. */
export function isAdmin(cookies: Partial<Record<string, string>>, password = process.env.ADMIN_PASSWORD): boolean {
  const token = cookies[ADMIN_COOKIE];
  if (!password || !token) return false;
  return sameToken(token, adminToken(password));
}

/** Set-Cookie value for a login (or, with null, a logout). */
export function adminCookie(password: string | null): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const value = password ? adminToken(password) : "";
  const maxAge = password ? WEEK_SECONDS : 0;
  return `${ADMIN_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

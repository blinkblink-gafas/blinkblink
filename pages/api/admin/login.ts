import type { NextApiRequest, NextApiResponse } from "next";
import { adminCookie, passwordMatches } from "@/lib/server/adminAuth";
import { formField, redirectTo } from "@/lib/server/formBody";

/** POST /api/admin/login — the login form on /admin/login. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }

  const password = process.env.ADMIN_PASSWORD;
  if (!passwordMatches(formField(req, "password"), password) || !password) {
    // Slows down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return redirectTo(res, "/admin/login?error=wrong");
  }

  res.setHeader("Set-Cookie", adminCookie(password));
  return redirectTo(res, "/admin");
}

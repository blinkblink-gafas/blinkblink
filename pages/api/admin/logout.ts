import type { NextApiRequest, NextApiResponse } from "next";
import { adminCookie } from "@/lib/server/adminAuth";
import { redirectTo } from "@/lib/server/formBody";

/** POST /api/admin/logout */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  res.setHeader("Set-Cookie", adminCookie(null));
  return redirectTo(res, "/admin/login");
}

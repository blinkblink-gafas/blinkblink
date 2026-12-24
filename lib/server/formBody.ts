import type { NextApiRequest } from "next";

/** One text field from a posted HTML form (Next parses urlencoded bodies), trimmed; "" when absent. */
export function formField(req: NextApiRequest, name: string): string {
  const body: unknown = req.body;
  if (!body || typeof body !== "object") return "";
  const value = (body as Record<string, unknown>)[name];
  return typeof value === "string" ? value.trim() : "";
}

/** Redirect after a form post (303 so the browser follows with GET). */
export function redirectTo(res: { redirect: (status: number, url: string) => void }, url: string): void {
  res.redirect(303, url);
}

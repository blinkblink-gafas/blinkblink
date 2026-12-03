import type { NextApiRequest, NextApiResponse } from "next";
import { buildSitemapXml, sitemapEntries } from "@/lib/seo";

/** GET /sitemap.xml (rewritten here in next.config.js) */
export default function handler(req: NextApiRequest, res: NextApiResponse<string>) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("Method not allowed");
  }

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  return res.status(200).send(buildSitemapXml(sitemapEntries()));
}

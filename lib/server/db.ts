import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * The order database (Neon Postgres, added from Vercel → Storage, which sets
 * DATABASE_URL). Server-only: never import this from a component.
 */
let client: NeonQueryFunction<false, false> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/** The SQL tag for queries. Throws when DATABASE_URL is missing, so a misconfigured deploy fails loudly. */
export function getSql(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  client ??= neon(url);
  return client;
}

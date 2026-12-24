// yarn db:setup — creates the order tables (db/schema.sql) and adds a stock
// row for every color in the catalog. Safe to run again: existing tables and
// stock counts are left alone, new colors are added with the sheet's stock
// (blank = "not counted").
//
// Needs DATABASE_URL, read from .env.local (copy it from Vercel → Storage).
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local (Vercel → Storage → your database → .env.local tab).");
  process.exit(1);
}

const sql = neon(url);
const root = new URL("../", import.meta.url);

const schema = readFileSync(new URL("db/schema.sql", root), "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

for (const statement of schema) {
  await sql.query(statement);
}
console.log(`Schema ready (${schema.length} statements).`);

const catalog = JSON.parse(readFileSync(new URL("data/catalog.generated.json", root), "utf8"));
let added = 0;
for (const item of catalog) {
  const rows = await sql`
    insert into stock (sku, quantity) values (${item.slug}, ${item.stock})
    on conflict (sku) do nothing
    returning sku`;
  added += rows.length;
}
console.log(`Stock: ${added} new colors added, ${catalog.length - added} already there (left unchanged).`);

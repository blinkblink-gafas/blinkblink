#!/usr/bin/env node
/**
 * Product photo tool.
 *
 *   yarn photos          check every photo and the catalog sheet, convert
 *                        PNG / WebP / JPEG / non-square photos into square JPGs,
 *                        and regenerate data/catalog.generated.json for the site
 *   yarn photos:check    the same checks, but change nothing (for CI / before a PR);
 *                        also fails if catalog.generated.json is out of date
 *
 * Layout (see README → "Product photos"):
 *
 *   public/images/products/<model>/<model>-<frame>-<lens>-<view>[-<n>].jpg
 *   e.g. public/images/products/soho/soho-honey-blue-front.jpg
 *
 * <view> is one of VIEWS below; a second shot of the same view gets a number
 * (angle-2). The catalog sheet data/products.csv has one row per color.
 */
import { readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PHOTOS_DIR = path.join(ROOT, "public", "images", "products");
const CATALOG = path.join(ROOT, "data", "products.csv");
const GENERATED = path.join(ROOT, "data", "catalog.generated.json");

export const VIEWS = ["front", "angle", "side", "model", "detail"];
const REQUIRED_VIEW = "front";
const RECOMMENDED_VIEWS = ["angle"];
const CATEGORIES = ["men", "women", "classic"];
const SHAPES = ["square", "rectangle", "round", "oval", "cat-eye", "aviator", "geometric"];
const MAX_SIZE = 1600; // px, longest side after conversion
const JPEG_QUALITY = 85;
const INPUT_TYPES = ["jpg", "jpeg", "png", "webp"];

const checkOnly = process.argv.includes("--check");
const errors = [];
const warnings = [];
const rel = (file) => path.relative(ROOT, file).split(path.sep).join("/");

/**
 * Splits "soho-honey-blue-angle-2.jpg" (in folder "soho") into
 * { color: "honey-blue", view: "angle", ext: "jpg" }, or returns an error message.
 */
export function parsePhotoName(model, fileName) {
  const match = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.([a-z]+)$/.exec(fileName);
  if (!match) return { error: "use lowercase letters, numbers and hyphens only, e.g. soho-honey-blue-front.jpg" };
  const [, base, ext] = match;
  if (!INPUT_TYPES.includes(ext)) return { error: `unsupported file type .${ext}` };
  if (!base.startsWith(`${model}-`)) return { error: `name must start with the folder name "${model}-"` };

  const parts = base.slice(model.length + 1).split("-");
  if (/^\d+$/.test(parts.at(-1)) && parts.length > 1) parts.pop(); // angle-2 → angle
  const view = parts.pop();
  if (!VIEWS.includes(view)) return { error: `must end with a view: ${VIEWS.join(", ")}` };
  if (parts.length === 0) return { error: "missing the color, e.g. soho-honey-blue-front.jpg" };
  return { color: parts.join("-"), view, ext };
}

/**
 * Square, at most MAX_SIZE, progressive JPG. Product shots are padded with
 * their own background; worn (model) photos are cropped to a square instead,
 * keeping the most interesting part. Returns the new path.
 */
async function convert(file, ext, view) {
  const input = await readFile(file);
  const meta = await sharp(input).metadata();
  const side = Math.min(view === "model" ? Math.min(meta.width, meta.height) : Math.max(meta.width, meta.height), MAX_SIZE);
  const isFinal = ext === "jpg" && meta.width === meta.height && meta.width <= MAX_SIZE;
  if (isFinal) return null;

  // Pad with the photo's own background color so the seam is invisible.
  const [r, g, b] = await sharp(input).extract({ left: 0, top: 0, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
  const background = { r, g, b };

  const output = await sharp(input)
    .rotate()
    .flatten({ background })
    .resize(side, side, view === "model" ? { fit: "cover", position: sharp.strategy.attention } : { fit: "contain", background })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer();

  const target = file.replace(/\.[a-z]+$/, ".jpg");
  if (target !== file && existsSync(target)) {
    errors.push(`${rel(file)}: ${rel(target)} already exists, remove one of them`);
    return null;
  }
  await writeFile(target, output);
  if (target !== file) await unlink(file);
  return { target, before: input.length, after: output.length };
}

/** Minimal CSV reader: comma-separated, optional double quotes, first row = headers. */
function parseCsv(text) {
  const rows = text
    .split(/\r?\n/)
    .map((line, index) => ({ line: index + 1, text: line }))
    .filter(({ text: line }) => line.trim() && !line.startsWith("#"))
    .map(({ line, text: content }) => ({
      line,
      cells: content.match(/("([^"]|"")*"|[^,]*)(,|$)/g).slice(0, -1).map((cell) => cell.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim()),
    }));
  const [header, ...data] = rows;
  const headers = header?.cells ?? [];
  return data.map(({ line, cells }) => ({ line, ...Object.fromEntries(headers.map((h, j) => [h, cells[j] ?? ""])) }));
}

async function main() {
  // 1. Photos: check names, convert where needed, and index them by model + color.
  const photos = new Map(); // "soho/honey-blue" -> Set of views
  const photoFiles = new Map(); // "soho/honey-blue" -> [{ url, view, order }]
  let converted = 0;
  let savedBytes = 0;

  const folders = (await readdir(PHOTOS_DIR, { withFileTypes: true })).filter((entry) => entry.isDirectory());
  for (const folder of folders) {
    const model = folder.name;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(model)) errors.push(`${rel(path.join(PHOTOS_DIR, model))}: folder name must be lowercase with hyphens`);

    for (const fileName of await readdir(path.join(PHOTOS_DIR, model))) {
      const file = path.join(PHOTOS_DIR, model, fileName);
      const parsed = parsePhotoName(model, fileName);
      if (parsed.error) {
        errors.push(`${rel(file)}: ${parsed.error}`);
        continue;
      }
      if (!parsed.color.includes("-")) warnings.push(`${rel(file)}: color "${parsed.color}" has one word; name both frame and lens, e.g. ${model}-tortoise-grey-${parsed.view}.jpg`);

      if (!checkOnly) {
        const result = await convert(file, parsed.ext, parsed.view);
        if (result) {
          converted += 1;
          savedBytes += result.before - result.after;
        }
      } else if (parsed.ext !== "jpg") {
        errors.push(`${rel(file)}: not a JPG yet, run "yarn photos" to convert it`);
      }

      const key = `${model}/${parsed.color}`;
      if (!photos.has(key)) photos.set(key, new Set());
      photos.get(key).add(parsed.view);
      if (!photoFiles.has(key)) photoFiles.set(key, []);
      const finalName = fileName.replace(/\.[a-z]+$/, ".jpg");
      const number = Number(/-(\d+)\.[a-z]+$/.exec(fileName)?.[1] ?? 1);
      photoFiles.get(key).push({ url: `/images/products/${model}/${finalName}`, view: parsed.view, order: VIEWS.indexOf(parsed.view) * 100 + number });
    }
  }

  // 2. Catalog sheet: every row needs photos, every photo set needs a row.
  const rows = existsSync(CATALOG) ? parseCsv(await readFile(CATALOG, "utf8")) : [];
  if (rows.length === 0) warnings.push(`${rel(CATALOG)} is missing or empty`);
  const listed = new Set();

  for (const row of rows) {
    const where = `${rel(CATALOG)} line ${row.line} (${row.model}/${row.color})`;
    const key = `${row.model}/${row.color}`;
    if (listed.has(key)) errors.push(`${where}: listed twice`);
    listed.add(key);

    const views = photos.get(key);
    if (!views?.has(REQUIRED_VIEW)) errors.push(`${where}: no ${REQUIRED_VIEW} photo (${row.model}/${row.model}-${row.color}-${REQUIRED_VIEW}.jpg)`);
    for (const view of RECOMMENDED_VIEWS) if (views && !views.has(view)) warnings.push(`${where}: no ${view} photo`);

    const missing = ["frame", "lens", "category", "shape", "price"].filter((column) => !row[column]);
    if (missing.length) warnings.push(`${where}: still to fill in: ${missing.join(", ")}`);
    if (row.category && !CATEGORIES.includes(row.category)) errors.push(`${where}: category must be ${CATEGORIES.join(" / ")}`);
    if (row.shape && !SHAPES.includes(row.shape)) errors.push(`${where}: shape must be one of ${SHAPES.join(", ")}`);
    if (row.price && !(Number(row.price) > 0)) errors.push(`${where}: price must be a number, e.g. 39 or 39.90`);
    if (row.stock && !/^\d+$/.test(row.stock)) errors.push(`${where}: stock must be a whole number`);
  }
  for (const key of photos.keys()) if (!listed.has(key)) warnings.push(`photos for ${key} have no row in ${rel(CATALOG)}`);

  // 3. The site's catalog file, built from the sheet rows that have a front photo.
  const catalog = rows
    .filter((row) => photos.get(`${row.model}/${row.color}`)?.has(REQUIRED_VIEW) && CATEGORIES.includes(row.category))
    .map((row) => {
      const name = row.model.replace(/(^|-)([a-z])/g, (_, dash, letter) => (dash ? " " : "") + letter.toUpperCase());
      const shape = row.shape || "square";
      const images = photoFiles
        .get(`${row.model}/${row.color}`)
        .sort((a, b) => a.order - b.order)
        .map(({ url, view }) => ({
          url,
          view,
          alt: `${name} ${shape.replace("-", " ")} sunglasses, ${row.frame.toLowerCase()} frame with ${row.lens.toLowerCase()} lenses, ${view === "model" ? "worn by a model" : `${view} view`}`,
        }));
      return {
        slug: `${row.model}-${row.color}`,
        model: row.model,
        name,
        category: row.category,
        shape,
        price: Number(row.price) || 0,
        frame: row.frame,
        lens: row.lens,
        stock: row.stock === "" ? null : Number(row.stock),
        images,
      };
    });
  const generated = `${JSON.stringify(catalog, null, 2)}\n`;
  const current = existsSync(GENERATED) ? (await readFile(GENERATED, "utf8")).replace(/\r\n/g, "\n") : "";
  if (current !== generated) {
    if (checkOnly) errors.push(`${rel(GENERATED)} is out of date, run "yarn photos"`);
    else await writeFile(GENERATED, generated);
  }

  // 4. Report.
  for (const message of errors) console.log(`ERROR  ${message}`);
  for (const message of warnings) console.log(`WARN   ${message}`);
  const total = [...photos.values()].reduce((sum, views) => sum + views.size, 0);
  console.log(
    `\n${folders.length} models, ${photos.size} colors, ${rows.length} catalog rows, ${catalog.length} products on the site` +
      (converted ? `; converted ${converted} photos to JPG, saved ${(savedBytes / 1e6).toFixed(1)} MB` : "") +
      `; ${errors.length} errors, ${warnings.length} warnings`
  );
  if (total === 0) console.log("No photos found.");
  if (errors.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

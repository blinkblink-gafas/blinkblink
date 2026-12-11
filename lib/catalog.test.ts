import { describe, expect, it } from "vitest";
import { allProducts, getFeaturedProducts, getNewProducts, getProduct, getModel, getModelVariants, listModelSlugs, listProducts, listProductSlugs } from "@/lib/catalog";

describe("catalog", () => {
  it("lists everything for 'all' or no category", () => {
    expect(listProducts()).toHaveLength(allProducts.length);
    expect(listProducts({ category: "all" })).toHaveLength(allProducts.length);
  });

  it("filters by category", () => {
    for (const category of ["men", "women", "classic"]) {
      const products = listProducts({ category });
      expect(products.length).toBeGreaterThan(0);
      expect(products.every((p) => p.category === category)).toBe(true);
    }
    expect(listProducts({ category: "sunglasses" })).toEqual([]);
    expect(listProducts({ category: "nope" })).toEqual([]);
  });

  it("searches name, category, shape, description and colors, case-insensitively, all terms required", () => {
    expect(listProducts({ q: "MIDNIGHT" }).map((p) => p.slug)).toEqual(["midnight"]);
    expect(listProducts({ q: "cat-eye" }).every((p) => p.shape === "cat-eye")).toBe(true);
    expect(listProducts({ q: "aviator pink" }).map((p) => p.slug)).toEqual(["flamingo"]);
    expect(listProducts({ q: "aviator zzzz" })).toEqual([]);
    expect(listProducts({ q: "   " })).toHaveLength(allProducts.length);
  });

  it("looks products up by slug", () => {
    expect(getProduct("midnight")?.id).toBe("p1");
    expect(getProduct("missing")).toBeUndefined();
    expect(listProductSlugs()).toHaveLength(allProducts.length);
  });

  it("puts bestsellers first in featured products", () => {
    const featured = getFeaturedProducts(4);
    expect(featured).toHaveLength(4);
    expect(featured[0]?.badges).toContain("Bestseller");
  });

  it("puts New-badged products first in new products", () => {
    const fresh = getNewProducts(4);
    expect(fresh).toHaveLength(4);
    expect(fresh.every((p) => p.badges?.includes("New"))).toBe(true);
  });

  it("only uses the three collections", () => {
    const categories = new Set(allProducts.map((p) => p.category));
    expect([...categories].sort()).toEqual(["classic", "men", "women"]);
  });

  it("groups the colors of one model, the product itself included", () => {
    const soho = getProduct("soho-honey-blue")!;
    expect(soho.name).toBe("Soho");
    expect(soho.images.map((image) => image.view)).toEqual(["front", "angle", "model"]);
    expect(getModelVariants(soho).map((p) => p.slug)).toEqual(getModel("soho").map((p) => p.slug));
    expect(getModel("soho")).toHaveLength(5);
  });

  it("treats a product without a model as a one-color model", () => {
    expect(getModel("pilot").map((p) => p.slug)).toEqual(["pilot"]);
    expect(getModel("no-such-model")).toEqual([]);
  });

  it("lists one page per model and one card per model in carousels", () => {
    const slugs = listModelSlugs();
    expect(slugs).toContain("soho");
    expect(slugs).not.toContain("soho-honey-blue");
    expect(new Set(slugs).size).toBe(slugs.length);
    const models = getNewProducts(8).map((p) => p.model ?? p.slug);
    expect(new Set(models).size).toBe(models.length);
  });
});

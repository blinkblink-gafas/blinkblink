import { describe, expect, it } from "vitest";
import { getProduct } from "@/lib/catalog";
import { colorSlug, modelSlug, onePerModel, productHref } from "@/lib/models";

describe("models", () => {
  it("splits a color product into model and color", () => {
    const product = getProduct("soho-crystal-indigo-sunset")!;
    expect(modelSlug(product)).toBe("soho");
    expect(colorSlug(product)).toBe("crystal-indigo-sunset");
    expect(productHref(product)).toBe("/product/soho?color=crystal-indigo-sunset");
  });

  it("links a one-color product straight to its page", () => {
    const product = getProduct("pilot")!;
    expect(modelSlug(product)).toBe("pilot");
    expect(productHref(product)).toBe("/product/pilot");
  });

  it("keeps the first color of each model, in order", () => {
    const products = ["soho-olive-brown", "pilot", "soho-honey-blue", "rova-black-yellow"].map((slug) => getProduct(slug)!);
    expect(onePerModel(products).map((p) => p.slug)).toEqual(["soho-olive-brown", "pilot", "rova-black-yellow"]);
  });
});

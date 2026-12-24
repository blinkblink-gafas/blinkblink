import { describe, expect, it } from "vitest";
import { applyStock, createOrderId, lineLabel, parseCheckoutItems, priceCheckout, shippingCentsFor, toCents } from "@/lib/orders";
import type { Product } from "@/types/product";

function product(id: string, price: number, inStock = true): Product {
  return {
    id,
    slug: id,
    name: "Soho",
    model: "soho",
    category: "classic",
    price,
    currency: "EUR",
    rating: 0,
    reviewCount: 0,
    images: [{ url: `/images/${id}.jpg`, alt: "" }],
    colors: ["Honey"],
    lensColors: ["Blue"],
    shape: "round",
    features: [],
    inStock,
  };
}

const catalog = [product("soho-honey-blue", 25), product("soho-black-grey", 25, false)];

describe("toCents and shippingCentsFor", () => {
  it("converts euros without float drift", () => {
    expect(toCents(3.95)).toBe(395);
    expect(toCents(19.99)).toBe(1999);
  });

  it("charges €3.95 under €50 and nothing from €50", () => {
    expect(shippingCentsFor(2500)).toBe(395);
    expect(shippingCentsFor(4999)).toBe(395);
    expect(shippingCentsFor(5000)).toBe(0);
    expect(shippingCentsFor(0)).toBe(0);
  });
});

describe("parseCheckoutItems", () => {
  it("merges repeated products", () => {
    expect(
      parseCheckoutItems({ items: [{ productId: "a", quantity: 1 }, { productId: "a", quantity: 2 }, { productId: "b", quantity: 1 }] })
    ).toEqual([
      { productId: "a", quantity: 3 },
      { productId: "b", quantity: 1 },
    ]);
  });

  it("rejects bad bodies and quantities", () => {
    expect(parseCheckoutItems(null)).toBeNull();
    expect(parseCheckoutItems({ items: [] })).toBeNull();
    expect(parseCheckoutItems({ items: [{ productId: "a", quantity: 0 }] })).toBeNull();
    expect(parseCheckoutItems({ items: [{ productId: "a", quantity: 1.5 }] })).toBeNull();
    expect(parseCheckoutItems({ items: [{ productId: "a", quantity: 11 }] })).toBeNull();
    expect(parseCheckoutItems({ items: [{ productId: 5, quantity: 1 }] })).toBeNull();
  });
});

describe("priceCheckout", () => {
  it("prices from the catalog, not the cart, and adds shipping", () => {
    const result = priceCheckout([{ productId: "soho-honey-blue", quantity: 1 }], catalog, null);
    expect(result).toMatchObject({ ok: true, subtotalCents: 2500, shippingCents: 395, totalCents: 2895 });
    if (result.ok) expect(result.lines[0]).toMatchObject({ sku: "soho-honey-blue", frame: "Honey", lens: "Blue", unitCents: 2500 });
  });

  it("ships free at €50", () => {
    expect(priceCheckout([{ productId: "soho-honey-blue", quantity: 2 }], catalog, null)).toMatchObject({ shippingCents: 0, totalCents: 5000 });
  });

  it("rejects products that are not for sale", () => {
    expect(priceCheckout([{ productId: "nope", quantity: 1 }], catalog, null)).toEqual({ ok: false, error: "unknown_product", sku: "nope" });
  });

  it("uses inStock without a stock database", () => {
    expect(priceCheckout([{ productId: "soho-black-grey", quantity: 1 }], catalog, null)).toMatchObject({ ok: false, error: "out_of_stock" });
  });

  it("uses database stock when given; uncounted (null or missing) means available", () => {
    const stock = new Map<string, number | null>([["soho-honey-blue", 1], ["soho-black-grey", null]]);
    expect(priceCheckout([{ productId: "soho-honey-blue", quantity: 2 }], catalog, stock)).toMatchObject({ ok: false, error: "out_of_stock" });
    expect(priceCheckout([{ productId: "soho-honey-blue", quantity: 1 }], catalog, stock)).toMatchObject({ ok: true });
    expect(priceCheckout([{ productId: "soho-black-grey", quantity: 3 }], catalog, stock)).toMatchObject({ ok: true });
  });
});

describe("createOrderId and lineLabel", () => {
  it("formats a BB- reference", () => {
    expect(createOrderId()).toMatch(/^BB-[A-Z2-9]{6}$/);
    expect(createOrderId(() => 0)).toBe("BB-AAAAAA");
  });

  it("names a line with its colors", () => {
    expect(lineLabel({ name: "Soho", frame: "Honey", lens: "Blue" })).toBe("Soho — Honey / Blue");
    expect(lineLabel({ name: "Soho", frame: "", lens: "" })).toBe("Soho");
  });
});

describe("applyStock", () => {
  it("marks counted colors with 0 left as sold out and leaves the rest", () => {
    const stock = new Map<string, number | null>([["soho-honey-blue", 0], ["soho-black-grey", 4]]);
    const [honey, black] = applyStock(catalog, stock);
    expect(honey?.inStock).toBe(false);
    expect(black?.inStock).toBe(true);
    expect(applyStock(catalog, null)).toBe(catalog);
    expect(applyStock(catalog, new Map())[1]?.inStock).toBe(false);
  });
});

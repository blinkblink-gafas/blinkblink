/**
 * Store policies shown around the site (product page, cart, trust badges).
 * These values are PLACEHOLDERS — confirm them before launch, since they
 * are promises to customers.
 */
export const storeConfig = {
  currency: "EUR",
  /** Orders at or above this subtotal ship free. */
  freeShippingThreshold: 50,
  /** Shipping price (euros) for orders below the free-shipping threshold. Owner decision, Dec 2026. */
  shippingPrice: 3.95,
  /** Countries we deliver to (ISO codes), offered on the payment page. */
  shippingCountries: ["ES"],
  /** Most units of one color per order; stops typos like "100" reaching payment. */
  maxQuantityPerItem: 10,
  /** Most different colors per order (Stripe metadata limits). */
  maxCartLines: 20,
  /** Days a customer has to return an order. */
  returnDays: 30,
  /** Products shown per page on category listings. */
  productsPerPage: 12,
} as const;

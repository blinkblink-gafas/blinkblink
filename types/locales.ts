import type { SortOption } from "@/types/filters";
import type { FrameShape, ProductCategory } from "@/types/product";

interface TitledText {
  title: string;
  subtitle: string;
}

/** A headline whose `accent` part is set in a colored italic ("Our *best-sellers*"). */
export interface AccentHeading {
  lead: string;
  accent: string;
}

export interface LocaleStrings {
  common: {
    brandName: string;
    addToCart: string;
    buyNow: string;
    viewAll: string;
    outOfStock: string;
    noImage: string;
    addToWishlist: string;
    removeFromWishlist: string;
    close: string;
    remove: string;
    discount: string;
    home: string;
    soldOut: string;
    quickAdd: string;
  };
  navbar: {
    links: {
      men: string;
      women: string;
      classic: string;
      shopAll: string;
      about: string;
    };
    aria: {
      mainNavigation: string;
      openMenu: string;
      closeMenu: string;
      home: string;
      search: string;
      account: string;
      cartWithCount: string;
      wishlistWithCount: string;
    };
    search: {
      placeholder: string;
      submit: string;
      close: string;
    };
  };
  /** Top announcement bar; `{amount}` and `{days}` come from storeConfig. */
  announcement: string;
  /** Scrolling strip under the hero; same placeholders as `announcement`. */
  marquee: string[];
  /** Display names for every category slug, including the "all" listing. */
  categories: Record<"all" | ProductCategory, string>;
  hero: {
    label: string;
    goToSlide: string;
    /** The words printed on each banner image. Shown as real text on phones; read by screen readers and Google everywhere. */
    slides: Record<"women" | "men" | "gifts", { lineOne: string; lineTwo: string; subtext: string; cta: string }>;
  };
  shopByCategory: {
    heading: AccentHeading;
    viewAll: string;
    descriptions: Record<ProductCategory, string>;
  };
  productBadges: {
    New: string;
    Bestseller: string;
    Sale: string;
    Limited: string;
  };
  bestSellers: {
    heading: AccentHeading;
  };
  newIn: {
    heading: AccentHeading;
  };
  carousel: {
    previous: string;
    next: string;
  };
  editorial: {
    lineOne: string;
    lineTwo: string;
  };
  /** Store banner above the newsletter (StoreBanner). The words printed on the picture, read by screen readers and Google. */
  storeBanner: {
    heading: { lead: string; accent: string; trail: string };
    address: string;
    /** What the banner's Google Maps link searches for: the shop's name and address, so it opens the blink blink listing. */
    mapsSearch: string;
    directions: string;
  };
  /**
   * Customer reviews on the homepage (Testimonials). PLACEHOLDER: sample
   * reviews; replace with real ones before launch. `model` is the frame's
   * model slug (e.g. "cassis"), used for the "Wearing" link and photo.
   */
  testimonials: {
    heading: AccentHeading;
    intro: string;
    /** Screen-reader text for the stars, e.g. "{rating} out of 5 stars". */
    rating: string;
    inStore: string;
    online: string;
    wearing: string;
    items: Array<{
      name: string;
      place: string;
      /** "store" or "online". */
      channel: string;
      rating: number;
      model: string;
      quote: string;
    }>;
  };
  newsletter: {
    heading: string;
    body: string;
    emailLabel: string;
    placeholder: string;
    submit: string;
    success: string;
    invalidEmail: string;
  };
  categoryPage: {
    emptyHeading: string;
    emptyMessage: string;
    resultsLabel: string;
    resultsLabelOne: string;
    browseAll: string;
    breadcrumb: string;
    subtitles: Record<"all" | ProductCategory, string>;
  };
  shapes: Record<"all" | FrameShape, string>;
  filters: {
    heading: string;
    sortLabel: string;
    sort: Record<SortOption, string>;
    shapeTabs: string;
    price: string;
    minPrice: string;
    maxPrice: string;
    frameColor: string;
    lensColor: string;
    frameShape: string;
    availability: string;
    inStock: string;
    clear: string;
    open: string;
    openWithCount: string;
    close: string;
    showResults: string;
    noResultsHeading: string;
    noResultsMessage: string;
    filterAndSort: string;
  };
  pagination: {
    label: string;
    previous: string;
    next: string;
    page: string;
  };
  productPage: {
    colorLabel: string;
    lensLabel: string;
    quantityLabel: string;
    reviewsLabel: string;
    decreaseQuantity: string;
    increaseQuantity: string;
    relatedHeading: AccentHeading;
    youSave: string;
    colorOption: string;
    colorCount: string;
    galleryLabel: string;
    photoOf: string;
    sections: { description: string; details: string; characteristics: string; shipping: string; returns: string };
    specs: { shape: string; frameColor: string; lensColor: string; features: string };
    shippingText: string;
    returnsText: string;
    trust: {
      freeDelivery: TitledText;
      easyReturns: TitledText;
      secureCheckout: TitledText;
    };
  };
  cart: {
    heading: string;
    itemCount: string;
    itemCountOne: string;
    emptyHeading: string;
    emptyMessage: string;
    continueShopping: string;
    subtotal: string;
    shippingNote: string;
    checkout: string;
    viewCart: string;
    closeDrawer: string;
    removeItem: string;
    decreaseItem: string;
    increaseItem: string;
    colorLabel: string;
    freeShippingProgress: string;
    freeShippingUnlocked: string;
  };
  checkout: {
    heading: string;
    contactHeading: string;
    shippingHeading: string;
    fields: {
      fullName: string;
      email: string;
      address: string;
      city: string;
      postalCode: string;
      country: string;
    };
    required: string;
    invalidEmail: string;
    summaryHeading: string;
    placeOrder: string;
    paymentNote: string;
    emptyHeading: string;
    emptyMessage: string;
  };
  orderSuccess: {
    heading: string;
    message: string;
    continue: string;
  };
  search: {
    heading: string;
    resultsHeading: string;
    prompt: string;
    loading: string;
    error: string;
    noResultsHeading: string;
    noResultsMessage: string;
  };
  wishlist: {
    heading: string;
    emptyHeading: string;
    emptyMessage: string;
    browse: string;
    loading: string;
  };
  account: {
    heading: string;
    message: string;
    wishlistLink: string;
  };
  footer: {
    tagline: string;
    shopHeading: string;
    helpHeading: string;
    companyHeading: string;
    links: {
      about: string;
      wishlist: string;
      cart: string;
      account: string;
    };
    social: {
      label: string;
      instagram: string;
      linkedin: string;
    };
    copyright: string;
  };
  about: {
    heading: string;
    intro: string;
    values: Array<{ title: string; body: string }>;
    cta: string;
  };
  notFound: {
    heading: string;
    message: string;
    back: string;
  };
  pages: {
    home: { title: string; description: string };
    about: { title: string; description: string };
    category: {
      title: string;
      /** Search-result titles per collection, filled into `title`. */
      titles: Record<"all" | ProductCategory, string>;
      descriptions: Record<"all" | ProductCategory, string>;
    };
    product: {
      title: string;
      description: string;
      /** Spanish frame-shape names for the bilingual search title ("Gafas de Sol Cuadradas"). */
      shapesEs: Record<FrameShape, string>;
    };
    cart: { title: string };
    checkout: { title: string };
    orderSuccess: { title: string };
    search: { title: string };
    wishlist: { title: string };
    account: { title: string };
    notFound: { title: string };
  };
}

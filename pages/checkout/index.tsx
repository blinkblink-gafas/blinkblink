import { useState } from "react";
import Image from "next/image";
import type { NextPage } from "next";
import { Lock } from "lucide-react";
import Seo from "@/components/layout/Seo";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Section from "@/components/ui/Section";
import { useAppSelector } from "@/store/hooks";
import { selectCartHydrated, selectCartItems, selectCartTotalPrice } from "@/store/slices/cartSlice";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { shippingCentsFor, toCents } from "@/lib/orders";
import { formatPrice } from "@/lib/utils";
import type { CheckoutSessionResponse } from "@/types/order";

/**
 * Order review before paying. "Continue to payment" asks the server to price
 * the cart and open a Stripe Checkout page, where the shopper enters their
 * email, address and payment. The order is saved once Stripe confirms payment
 * (see pages/api/stripe/webhook.ts) and the shopper lands on /checkout/success.
 */
const CheckoutPage: NextPage = () => {
  const t = useTranslation();
  const hydrated = useAppSelector(selectCartHydrated);
  const items = useAppSelector(selectCartItems);
  const subtotal = useAppSelector(selectCartTotalPrice);
  const shipping = shippingCentsFor(toCents(subtotal)) / 100;

  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async () => {
    setIsRedirecting(true);
    setError(null);
    try {
      const response = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items.map(({ productId, quantity }) => ({ productId, quantity })) }),
      });
      const data = (await response.json()) as CheckoutSessionResponse;
      if ("url" in data) {
        window.location.assign(data.url);
        return;
      }
      const name = items.find((item) => item.productId === data.sku)?.name ?? "";
      const message =
        data.error === "out_of_stock"
          ? t.checkout.errors.outOfStock
          : data.error === "unknown_product"
            ? t.checkout.errors.unavailable
            : t.checkout.errors.generic;
      setError(formatTranslation(message, { name }));
    } catch {
      setError(t.checkout.errors.generic);
    }
    setIsRedirecting(false);
  };

  if (!hydrated) {
    return (
      <>
        <Seo title={t.pages.checkout.title} noIndex />
        <Section>
          <div className="min-h-[40vh]" aria-busy="true" />
        </Section>
      </>
    );
  }

  if (items.length === 0) {
    return (
      <>
        <Seo title={t.pages.checkout.title} noIndex />
        <Section>
          <EmptyState
            isPageHeading
            heading={t.checkout.emptyHeading}
            message={t.checkout.emptyMessage}
            actionLabel={t.cart.continueShopping}
            actionHref="/category/all"
          />
        </Section>
      </>
    );
  }

  return (
    <>
      <Seo title={t.pages.checkout.title} noIndex />

      <Section>
        <h1 className="text-[28px] font-black tracking-[-0.03em] text-text-primary sm:text-[36px]">{t.checkout.heading}</h1>

        <div className="mx-auto mt-8 grid max-w-xl gap-6">
          <section aria-labelledby="checkout-summary" className="h-fit rounded-2xl bg-white ring-1 ring-ink/10 p-6">
            <h2 id="checkout-summary" className="text-lg font-bold">{t.checkout.summaryHeading}</h2>
            <ul className="mt-4 divide-y divide-ink/10">
              {items.map((item) => (
                <li key={`${item.productId}-${item.color ?? ""}`} className="flex items-center gap-3 py-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                    {item.image && <Image src={item.image} alt="" fill className="object-cover" sizes="56px" />}
                    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-primary">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-small font-semibold">{item.name}</p>
                    {item.color && <p className="text-small text-text-secondary">{item.color}</p>}
                  </div>
                  <p className="text-small font-semibold">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex flex-col gap-2 border-t border-ink/10 pt-4 text-body">
              <div className="flex items-center justify-between">
                <dt>{t.cart.subtotal}</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>{t.checkout.shipping}</dt>
                <dd>{shipping === 0 ? t.checkout.shippingFree : formatPrice(shipping)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-ink/10 pt-3 text-lg">
                <dt className="font-bold">{t.checkout.total}</dt>
                <dd className="font-bold">{formatPrice(subtotal + shipping)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-small text-text-secondary">{t.checkout.vatNote}</p>
          </section>

          <p className="text-small text-text-secondary">{t.checkout.deliveryNote}</p>

          {error && (
            <p role="alert" className="rounded-xl bg-accent-pink/15 p-4 text-small font-semibold">
              {error}
            </p>
          )}

          <Button type="button" size="lg" onClick={handlePay} disabled={isRedirecting} aria-busy={isRedirecting} icon={<Lock size={18} aria-hidden="true" />} className="w-full">
            {isRedirecting ? t.checkout.paying : `${t.checkout.pay} · ${formatPrice(subtotal + shipping)}`}
          </Button>
          <p className="text-center text-small text-text-secondary">{t.checkout.secureNote}</p>
        </div>
      </Section>
    </>
  );
};

export default CheckoutPage;

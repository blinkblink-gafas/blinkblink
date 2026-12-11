import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { storeConfig } from "@/lib/storeConfig";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types/product";

/**
 * Description / Characteristics / Shipping / Returns as expandable rows. Built on
 * native <details>, so it works with the keyboard and screen readers without
 * extra code. Description starts open.
 */
export default function ProductAccordion({ product }: { product: Product }) {
  const t = useTranslation();
  const specs = [
    { label: t.productPage.specs.shape, value: t.shapes[product.shape] },
    { label: t.productPage.specs.frameColor, value: product.colors.join(", ") },
    { label: t.productPage.specs.lensColor, value: product.lensColors.join(", ") },
    { label: t.productPage.specs.features, value: product.features.join(" · ") },
  ].filter((spec) => spec.value);

  return (
    <div className="border-t border-ink/15">
      {product.description && (
        <Row title={t.productPage.sections.description} defaultOpen>
          <p>{product.description}</p>
        </Row>
      )}
      <Row title={t.productPage.sections.characteristics}>
        <dl className="divide-y divide-ink/10">
          {specs.map(({ label, value }) => (
            <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-text-primary">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Row>
      <Row title={t.productPage.sections.shipping}>
        <p>{formatTranslation(t.productPage.shippingText, { amount: formatPrice(storeConfig.freeShippingThreshold) })}</p>
      </Row>
      <Row title={t.productPage.sections.returns}>
        <p>{formatTranslation(t.productPage.returnsText, { days: storeConfig.returnDays })}</p>
      </Row>
    </div>
  );
}

function Row({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="group border-b border-ink/15">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-xs font-semibold uppercase tracking-[0.08em] text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <Plus size={18} strokeWidth={1.75} aria-hidden="true" className="transition-transform group-open:rotate-45" />
      </summary>
      <div className="pb-5 text-small text-text-secondary">{children}</div>
    </details>
  );
}

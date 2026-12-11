import Image from "next/image";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";

interface ColorOptionsProps {
  /** Every color of the model. */
  variants: Product[];
  selectedId: string;
  onSelect: (variant: Product) => void;
}

/** The colors of one model as small photo tiles; picking one swaps the page to that color. */
export default function ColorOptions({ variants, selectedId, onSelect }: ColorOptionsProps) {
  const t = useTranslation();
  const selected = variants.find((variant) => variant.id === selectedId);

  return (
    <div>
      <p className="text-small text-text-secondary">
        {t.productPage.colorLabel}:{" "}
        {selected && (
          <span className="font-semibold text-text-primary">
            {selected.colors[0]} / {selected.lensColors[0]}
          </span>
        )}
        {variants.length > 1 && <span className="ml-2">· {formatTranslation(t.productPage.colorCount, { count: variants.length })}</span>}
      </p>

      {variants.length > 1 && (
        <div role="radiogroup" aria-label={t.productPage.colorLabel} className="mt-3 flex flex-wrap gap-2">
          {variants.map((variant) => {
            const isSelected = variant.id === selectedId;
            const label = formatTranslation(t.productPage.colorOption, { frame: variant.colors[0] ?? "", lens: variant.lensColors[0] ?? "" });
            const image = variant.images[0];
            return (
              <button
                key={variant.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={variant.inStock ? label : `${label} (${t.common.soldOut})`}
                title={label}
                onClick={() => onSelect(variant)}
                className={cn(
                  "relative h-14 w-20 bg-white ring-1 ring-inset transition",
                  isSelected ? "ring-2 ring-ink" : "ring-ink/15 hover:ring-ink/50",
                  !variant.inStock && "opacity-40"
                )}
              >
                {image && <Image src={image.url} alt="" fill sizes="80px" className="object-contain p-1.5" />}
                {!variant.inStock && <span aria-hidden="true" className="absolute inset-0 m-auto h-px w-[110%] -rotate-[30deg] bg-ink/60" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

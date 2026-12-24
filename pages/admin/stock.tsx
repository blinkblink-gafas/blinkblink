import type { GetServerSideProps, NextPage } from "next";
import AdminNotice from "@/components/admin/AdminNotice";
import AdminShell from "@/components/admin/AdminShell";
import Button from "@/components/ui/Button";
import { getSellableProducts } from "@/lib/catalog";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { lineLabel } from "@/lib/orders";
import { isAdmin } from "@/lib/server/adminAuth";
import { isDatabaseConfigured } from "@/lib/server/db";
import { getStockMap } from "@/lib/server/stock";

interface StockRow {
  sku: string;
  label: string;
  quantity: number | null;
}

interface AdminStockProps {
  rows: StockRow[];
  notice: { kind: "saved" | "invalid"; sku: string } | null;
  hasDatabase: boolean;
}

/** Units left per color. Every color in the catalog is listed, so new models show up here automatically. */
const AdminStockPage: NextPage<AdminStockProps> = ({ rows, notice, hasDatabase }) => {
  const t = useTranslation();
  const s = t.admin.stock;
  const noticeName = rows.find((row) => row.sku === notice?.sku)?.label ?? notice?.sku ?? "";

  return (
    <AdminShell active="stock" heading={s.heading}>
      {!hasDatabase ? (
        <AdminNotice message={t.admin.noDatabase} tone="error" />
      ) : (
        <div className="flex flex-col gap-6">
          <p className="max-w-2xl text-body text-text-secondary">{s.intro}</p>
          <AdminNotice
            message={notice ? (notice.kind === "saved" ? formatTranslation(s.saved, { name: noticeName }) : s.invalid) : null}
            tone={notice?.kind === "invalid" ? "error" : "success"}
          />

          <div className="rounded-2xl bg-white ring-1 ring-ink/10">
            <div className="hidden grid-cols-[1fr_10rem_auto] gap-4 border-b border-ink/10 px-5 py-3 text-small font-semibold sm:grid">
              <span>{s.product}</span>
              <span>{s.quantity}</span>
              <span className="sr-only">{s.save}</span>
            </div>
            <ul className="divide-y divide-ink/10">
              {rows.map((row) => (
                <li key={row.sku} id={row.sku}>
                  <form method="post" action="/api/admin/stock" className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-3 sm:grid-cols-[1fr_10rem_auto]">
                    <input type="hidden" name="sku" value={row.sku} />
                    <label htmlFor={`stock-${row.sku}`} className="col-span-2 text-small font-semibold sm:col-span-1">
                      {row.label}
                      {row.quantity === 0 && <span className="ml-2 text-accent-pink">{t.common.soldOut}</span>}
                    </label>
                    <input
                      id={`stock-${row.sku}`}
                      name="quantity"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      defaultValue={row.quantity ?? ""}
                      placeholder={s.notCounted}
                      className="w-full rounded-xl bg-white px-3 py-2 text-small outline-none ring-1 ring-inset ring-ink/20 focus-visible:ring-2 focus-visible:ring-ink"
                    />
                    <Button type="submit" size="sm" variant="ghost" aria-label={formatTranslation(s.saveLabel, { name: row.label })}>
                      {s.save}
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </AdminShell>
  );
};

export const getServerSideProps: GetServerSideProps<AdminStockProps> = async ({ req, query }) => {
  if (!isAdmin(req.cookies)) return { redirect: { destination: "/admin/login", permanent: false } };
  if (!isDatabaseConfigured()) return { props: { rows: [], notice: null, hasDatabase: false } };

  const stock = (await getStockMap()) ?? new Map<string, number | null>();
  const rows = getSellableProducts().map((product) => ({
    sku: product.id,
    label: lineLabel({ name: product.name, frame: product.colors[0] ?? "", lens: product.lensColors[0] ?? "" }),
    quantity: stock.get(product.id) ?? null,
  }));

  const kind: "saved" | "invalid" | null = query.notice === "saved" || query.notice === "invalid" ? query.notice : null;
  const notice = kind && typeof query.sku === "string" ? { kind, sku: query.sku } : null;
  return { props: { rows, notice, hasDatabase: true } };
};

export default AdminStockPage;

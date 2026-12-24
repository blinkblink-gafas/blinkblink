import Link from "next/link";
import type { GetServerSideProps, NextPage } from "next";
import AdminNotice from "@/components/admin/AdminNotice";
import AdminShell from "@/components/admin/AdminShell";
import Button from "@/components/ui/Button";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { formatCents, lineLabel } from "@/lib/orders";
import { cn } from "@/lib/utils";
import { isAdmin } from "@/lib/server/adminAuth";
import { isDatabaseConfigured } from "@/lib/server/db";
import { listOrders } from "@/lib/server/orderStore";
import type { Order, OrderStatus } from "@/types/order";

type Filter = OrderStatus | "all";
type Notice = "shipped" | "emailFailed" | "notFound" | "missingFields";

interface AdminOrdersProps {
  orders: Order[];
  filter: Filter;
  notice: { kind: Notice; orderId: string } | null;
  hasDatabase: boolean;
}

const FILTERS: Filter[] = ["paid", "shipped", "all"];
const NOTICES: Notice[] = ["shipped", "emailFailed", "notFound", "missingFields"];

/** Shop times, whatever server region renders the page. */
function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(iso));
}

const inputClass = "w-full rounded-xl bg-white px-3 py-2 text-small outline-none ring-1 ring-inset ring-ink/20 focus-visible:ring-2 focus-visible:ring-ink";

/** Orders to pack and ship, newest first. "Mark shipped" saves the tracking number and emails the customer. */
const AdminOrdersPage: NextPage<AdminOrdersProps> = ({ orders, filter, notice, hasDatabase }) => {
  const t = useTranslation();
  const s = t.admin.orders;

  const noticeTemplates: Record<Notice, string> = {
    shipped: s.shippedNotice,
    emailFailed: s.emailFailed,
    notFound: s.notFound,
    missingFields: s.missingFields,
  };
  const noticeText = notice ? formatTranslation(noticeTemplates[notice.kind], { orderId: notice.orderId }) : null;

  return (
    <AdminShell active="orders" heading={s.heading}>
      {!hasDatabase ? (
        <AdminNotice message={t.admin.noDatabase} tone="error" />
      ) : (
        <div className="flex flex-col gap-6">
          <AdminNotice message={noticeText} tone={notice?.kind === "shipped" ? "success" : "error"} />

          <nav aria-label={s.filterLabel} className="flex flex-wrap gap-2">
            {FILTERS.map((value) => (
              <Link
                key={value}
                href={value === "paid" ? "/admin" : `/admin?status=${value}`}
                aria-current={filter === value ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-small font-semibold",
                  filter === value ? "bg-primary text-ink" : "bg-white ring-1 ring-ink/15 hover:bg-surface"
                )}
              >
                {value === "all" ? s.filterAll : s.status[value]}
              </Link>
            ))}
          </nav>

          {orders.length === 0 && <p className="text-body text-text-secondary">{s.empty}</p>}

          <ul className="flex flex-col gap-4">
            {orders.map((order) => {
              const a = order.shipping;
              return (
                <li key={order.id} className="rounded-2xl bg-white p-5 ring-1 ring-ink/10">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-bold">{order.id}</h2>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-bold uppercase",
                        order.status === "paid" ? "bg-primary" : "bg-surface ring-1 ring-ink/10"
                      )}
                    >
                      {s.status[order.status]}
                    </span>
                  </div>
                  <p className="text-small text-text-secondary">{formatTranslation(s.placed, { date: formatDate(order.createdAt) })}</p>

                  <div className="mt-4 grid gap-4 text-small sm:grid-cols-3">
                    <div>
                      <h3 className="font-semibold">{s.items}</h3>
                      <ul className="mt-1">
                        {order.lines.map((line) => (
                          <li key={line.sku}>
                            {line.quantity} × {lineLabel(line)}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-text-secondary">
                        {formatTranslation(s.total, { amount: formatCents(order.totalCents), shipping: formatCents(order.shippingCents) })}
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold">{s.shipTo}</h3>
                      {a && (
                        <address className="mt-1 not-italic">
                          {[a.name, a.line1, a.line2, `${a.postalCode} ${a.city}`, a.state, a.country]
                            .filter(Boolean)
                            .map((line) => (
                              <span key={line} className="block">
                                {line}
                              </span>
                            ))}
                        </address>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold">{s.contact}</h3>
                      <p className="mt-1 break-words">
                        <a href={`mailto:${order.email}`} className="underline underline-offset-2">
                          {order.email}
                        </a>
                      </p>
                      {order.phone && <p>{order.phone}</p>}
                    </div>
                  </div>

                  {order.status === "paid" ? (
                    <form method="post" action="/api/admin/ship" className="mt-5 grid items-end gap-3 border-t border-ink/10 pt-4 sm:grid-cols-[1fr_1fr_auto]">
                      <input type="hidden" name="orderId" value={order.id} />
                      <div className="flex flex-col gap-1">
                        <label htmlFor={`carrier-${order.id}`} className="text-small font-semibold">
                          {s.carrier}
                        </label>
                        <input id={`carrier-${order.id}`} name="carrier" required placeholder={s.carrierPlaceholder} className={inputClass} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor={`tracking-${order.id}`} className="text-small font-semibold">
                          {s.tracking}
                        </label>
                        <input id={`tracking-${order.id}`} name="trackingNumber" required className={inputClass} />
                      </div>
                      <Button type="submit" size="sm">
                        {s.markShipped}
                      </Button>
                    </form>
                  ) : (
                    order.shippedAt && (
                      <p className="mt-4 border-t border-ink/10 pt-4 text-small text-text-secondary">
                        {formatTranslation(s.shippedOn, {
                          date: formatDate(order.shippedAt),
                          carrier: order.carrier ?? "",
                          trackingNumber: order.trackingNumber ?? "",
                        })}
                      </p>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </AdminShell>
  );
};

export const getServerSideProps: GetServerSideProps<AdminOrdersProps> = async ({ req, query }) => {
  if (!isAdmin(req.cookies)) return { redirect: { destination: "/admin/login", permanent: false } };

  const filter: Filter = FILTERS.find((value) => value === query.status) ?? "paid";
  const kind = NOTICES.find((value) => value === query.notice);
  const notice = kind ? { kind, orderId: typeof query.order === "string" ? query.order : "" } : null;

  if (!isDatabaseConfigured()) return { props: { orders: [], filter, notice: null, hasDatabase: false } };

  const orders = await listOrders(filter === "all" ? undefined : filter);
  return { props: { orders, filter, notice, hasDatabase: true } };
};

export default AdminOrdersPage;

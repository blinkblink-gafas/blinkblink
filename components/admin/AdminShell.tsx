import type { ReactNode } from "react";
import Link from "next/link";
import Seo from "@/components/layout/Seo";
import Section from "@/components/ui/Section";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface AdminShellProps {
  active: "orders" | "stock";
  heading: string;
  children: ReactNode;
}

/** Frame for the logged-in admin pages: heading, section tabs and logout. */
export default function AdminShell({ active, heading, children }: AdminShellProps) {
  const t = useTranslation();
  const tabs = [
    { key: "orders", href: "/admin", label: t.admin.nav.orders },
    { key: "stock", href: "/admin/stock", label: t.admin.nav.stock },
  ] as const;

  return (
    <>
      <Seo title={`${heading} · ${t.pages.admin.title}`} noIndex />
      <Section>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label={t.admin.nav.label} className="flex gap-2">
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={active === tab.key ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-small font-semibold",
                  active === tab.key ? "bg-ink text-white" : "bg-white ring-1 ring-ink/15 hover:bg-surface"
                )}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
          <form method="post" action="/api/admin/logout">
            <button type="submit" className="text-small font-semibold underline underline-offset-4">
              {t.admin.nav.logout}
            </button>
          </form>
        </div>
        <h1 className="mt-6 text-[28px] font-black tracking-[-0.03em] sm:text-[36px]">{heading}</h1>
        <div className="mt-6">{children}</div>
      </Section>
    </>
  );
}

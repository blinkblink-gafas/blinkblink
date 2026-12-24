import type { GetServerSideProps, NextPage } from "next";
import AdminNotice from "@/components/admin/AdminNotice";
import Seo from "@/components/layout/Seo";
import Button from "@/components/ui/Button";
import Section from "@/components/ui/Section";
import { useTranslation } from "@/lib/i18n";
import { isAdmin } from "@/lib/server/adminAuth";

interface AdminLoginProps {
  wrongPassword: boolean;
  configured: boolean;
}

/** Password form for the shop admin. Works without JavaScript (plain form post). */
const AdminLoginPage: NextPage<AdminLoginProps> = ({ wrongPassword, configured }) => {
  const t = useTranslation();
  const s = t.admin.login;

  return (
    <>
      <Seo title={t.pages.admin.title} noIndex />
      <Section>
        <div className="mx-auto max-w-sm rounded-2xl bg-white p-6 ring-1 ring-ink/10">
          <h1 className="text-[28px] font-black tracking-[-0.03em]">{s.heading}</h1>
          {configured ? (
            <form method="post" action="/api/admin/login" className="mt-6 flex flex-col gap-4">
              <AdminNotice message={wrongPassword ? s.wrong : null} tone="error" />
              <div className="flex flex-col gap-1">
                <label htmlFor="admin-password" className="text-small font-semibold">
                  {s.password}
                </label>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="rounded-xl bg-white px-4 py-2.5 text-body outline-none ring-1 ring-inset ring-ink/20 focus-visible:ring-2 focus-visible:ring-ink"
                />
              </div>
              <Button type="submit">{s.submit}</Button>
            </form>
          ) : (
            <p className="mt-4 text-body text-text-secondary">{s.notConfigured}</p>
          )}
        </div>
      </Section>
    </>
  );
};

export const getServerSideProps: GetServerSideProps<AdminLoginProps> = async ({ req, query }) => {
  if (isAdmin(req.cookies)) return { redirect: { destination: "/admin", permanent: false } };
  return { props: { wrongPassword: query.error === "wrong", configured: Boolean(process.env.ADMIN_PASSWORD) } };
};

export default AdminLoginPage;

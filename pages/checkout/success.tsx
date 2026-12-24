import { useEffect } from "react";
import Link from "next/link";
import type { GetServerSideProps, NextPage } from "next";
import { PartyPopper } from "lucide-react";
import Seo from "@/components/layout/Seo";
import Button from "@/components/ui/Button";
import Section from "@/components/ui/Section";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearCart, selectCartHydrated } from "@/store/slices/cartSlice";
import { formatTranslation, useTranslation } from "@/lib/i18n";
import { getStripe } from "@/lib/server/stripe";

interface OrderSuccessProps {
  orderId: string;
  email: string | null;
  /** False while a delayed payment method is still confirming. */
  paid: boolean;
}

/**
 * Where Stripe sends the shopper after paying. The order details come from
 * Stripe itself (not the URL), so the page can't be faked by editing the link.
 */
const OrderSuccessPage: NextPage<OrderSuccessProps> = ({ orderId, email, paid }) => {
  const t = useTranslation();
  const dispatch = useAppDispatch();
  const hydrated = useAppSelector(selectCartHydrated);

  // The cart has been bought: empty it. Coming back from Stripe is a full page
  // load, so wait for the saved cart to be restored or it would reappear.
  useEffect(() => {
    if (hydrated) dispatch(clearCart());
  }, [dispatch, hydrated]);

  return (
    <>
      <Seo title={t.pages.orderSuccess.title} noIndex />

      <Section>
        <div className="mx-auto flex max-w-lg flex-col items-center rounded-2xl bg-white p-8 text-center shadow-lg shadow-ink/5 ring-1 ring-ink/10">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-primary">
            <PartyPopper size={30} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-[28px] font-black tracking-[-0.02em]">{t.orderSuccess.heading}</h1>
          <p className="mt-3 text-body font-semibold">{formatTranslation(t.orderSuccess.message, { orderId })}</p>
          <p className="mt-2 text-body text-text-secondary">
            {paid ? (email ? formatTranslation(t.orderSuccess.emailNote, { email }) : null) : t.orderSuccess.pendingMessage}
          </p>
          <Button asChild variant="secondary" className="mt-8">
            <Link href="/category/all">{t.orderSuccess.continue}</Link>
          </Button>
        </div>
      </Section>
    </>
  );
};

export const getServerSideProps: GetServerSideProps<OrderSuccessProps> = async ({ query }) => {
  const sessionId = typeof query.session_id === "string" ? query.session_id : "";
  if (!sessionId.startsWith("cs_")) return { redirect: { destination: "/", permanent: false } };

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.status !== "complete") return { redirect: { destination: "/checkout", permanent: false } };
    return {
      props: {
        orderId: session.metadata?.orderId || session.client_reference_id || "",
        email: session.customer_details?.email ?? null,
        paid: session.payment_status === "paid",
      },
    };
  } catch (error) {
    console.error("[success] could not load session:", error);
    return { redirect: { destination: "/", permanent: false } };
  }
};

export default OrderSuccessPage;

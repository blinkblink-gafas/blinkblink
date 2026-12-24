import { useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { isValidEmail } from "@/lib/checkout";
import { useTranslation } from "@/lib/i18n";

/**
 * Full-width yellow email signup ("Don't blink. You might miss it."). There is no email service yet, so a
 * valid address just shows a thank-you. To go live, send `email` to your
 * provider (Mailchimp, Klaviyo, Brevo…) in `handleSubmit` — ideally via a
 * `pages/api/newsletter.ts` route so API keys stay on the server.
 */
export default function NewsletterSignup() {
  const t = useTranslation();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError(t.newsletter.invalidEmail);
      return;
    }
    setError(null);
    setIsSubscribed(true);
  };

  return (
    <section className="w-full bg-primary text-ink">
      <div className="mx-auto grid w-full max-w-section items-end gap-6 px-4 py-10 lg:grid-cols-2 md:px-8 md:py-12 lg:px-12">
        <div>
          <h2 className="whitespace-pre-line font-display text-[38px] font-extrabold uppercase leading-[0.9] min-[360px]:text-[44px] sm:text-[56px]">{t.newsletter.heading}</h2>
          <p className="mt-3 whitespace-pre-line text-small">{t.newsletter.body}</p>
        </div>

        {isSubscribed ? (
          <p role="status" className="flex items-center gap-2 bg-white px-5 py-4 text-small font-semibold text-ink">
            <Check size={18} className="shrink-0 text-accent-pink" aria-hidden="true" />
            {t.newsletter.success}
          </p>
        ) : (
          <form noValidate onSubmit={handleSubmit}>
            {/* Phones: field, then a full-width black button below it. Wider: one underlined row. */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-0 sm:border-b-2 sm:border-ink">
              <label htmlFor="newsletter-email" className="sr-only">
                {t.newsletter.emailLabel}
              </label>
              <input
                id="newsletter-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError(null);
                }}
                placeholder={t.newsletter.placeholder}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "newsletter-error" : undefined}
                className="min-w-0 flex-1 border-b-2 border-ink bg-transparent py-3 text-body text-ink outline-none placeholder:text-ink/60 sm:border-b-0"
              />
              <button
                type="submit"
                className="group flex h-12 shrink-0 items-center justify-center gap-2 bg-ink px-5 text-small font-semibold uppercase tracking-[0.08em] text-white sm:h-11 sm:justify-start sm:bg-transparent sm:px-0 sm:pl-3 sm:text-ink"
              >
                {t.newsletter.submit}
                <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
              </button>
            </div>
            {error && (
              <p id="newsletter-error" className="mt-2 text-small font-semibold text-ink">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}

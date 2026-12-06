import Link from "next/link";
import { JsonLd } from "@/app/components/JsonLd";
import { MarketingShell } from "@/app/components/MarketingShell";
import { OpenFaqList } from "@/app/components/OpenFaqList";
import { WhatsappLinkGenerator } from "@/app/components/WhatsappLinkGenerator";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildFreeToolJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-config";

const PATH = "/tools/whatsapp-payment-link-generator";
const TITLE = "WhatsApp Payment Reminder Link Generator (wa.me)";
const HEADLINE =
  "Free WhatsApp Payment Reminder Link Generator (Zero-API wa.me)";
const DESCRIPTION =
  "Generate polite, prefilled WhatsApp payment reminder links (wa.me) for Stripe, Wise, PayPal, UPI, or bank links. Free, browser-only, no API required.";

export const metadata = buildPageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH,
  keywords: [
    "WhatsApp payment reminder link generator",
    "wa.me payment reminder generator",
    "WhatsApp invoice reminder link",
    "prefilled WhatsApp payment message",
    "freelance WhatsApp payment nudge tool",
  ],
});

const FAQS = [
  {
    q: "How does this WhatsApp payment reminder link generator work?",
    a: "It formats your client's phone number into WhatsApp's official Click to Chat format (digits only, with country code) and URL-encodes your polite payment reminder plus payment link into a standard https://wa.me/<number>?text=<message> link. Clicking it opens WhatsApp with the message prefilled so you can review and tap Send.",
  },
  {
    q: "Is any client phone number or invoice data sent to a server?",
    a: "No. Everything runs locally inside your browser. Neither phone numbers, amounts, nor payment links are transmitted or stored anywhere.",
  },
  {
    q: "Does this require a WhatsApp Business API account?",
    a: "No. Standard wa.me links work with both regular WhatsApp and WhatsApp Business on iOS, Android, macOS, Windows, and WhatsApp Web with zero API approval or per-message charges.",
  },
  {
    q: "How do I automate email follow-ups alongside WhatsApp nudges?",
    a: "Use PingCue to run scheduled escalating email reminders (-3d, 0d, +3d, +7d, +14d, +30d) for each payment link automatically, with 1-click Pause when a client promises a date and 1-click prefilled WhatsApp nudges when an email goes quiet.",
  },
] as const;

export default function WhatsappPaymentLinkGeneratorPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Guides & Tools", path: "/guides" },
    { name: "WhatsApp Payment Link Generator", path: PATH },
  ] as const;

  return (
    <MarketingShell breadcrumbs={breadcrumbs}>
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs, siteUrl)} />
      <JsonLd
        data={buildFreeToolJsonLd({
          name: `${TITLE} — PingCue`,
          description: DESCRIPTION,
          path: PATH,
          featureList: [
            "Normalizes international phone numbers to E.164 digits for wa.me links",
            "5 escalation tone presets from Friendly (-3d, 0d, Partial) to Firm (+7d) and Final notice (+30d)",
            "Supports USD, EUR, GBP, and INR currency formatting",
            "Works with Stripe payment links, Wise, PayPal, UPI, Razorpay, and bank transfer URLs",
            "100% client-side execution with zero WhatsApp API setup",
          ],
          siteUrl,
        })}
      />
      <JsonLd data={buildFaqJsonLd(FAQS)} />

      <article>
        <header className="max-w-3xl">
          <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-[#C3F584] px-3 py-1 text-xs font-semibold text-[#111111]">
            Free Tool · Zero-API wa.me Builder
          </span>
          <h1 className="mt-4 font-sans text-[32px] font-semibold leading-[1.08] tracking-[-0.04em] text-[#111111] sm:text-[44px]">
            {HEADLINE}
          </h1>
          <p className="mt-4 text-[16px] leading-[1.65] text-[#52525B] sm:text-[17px]">
            Stop copying awkward messages by hand or paying for WhatsApp
            Business API setups. Enter your client&apos;s number, remaining
            balance, and payment link to build a ready-to-send{" "}
            <code className="rounded bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[0.9em] text-[#111111]">
              wa.me
            </code>{" "}
            payment nudge in seconds.
          </p>
        </header>

        <div className="mt-8">
          <WhatsappLinkGenerator />
        </div>

        {/* Country code quick reference */}
        <section
          aria-labelledby="country-format-heading"
          className="mt-10 rounded-[24px] border border-black/[0.08] bg-white p-5 sm:p-6"
        >
          <h2
            id="country-format-heading"
            className="font-sans text-[20px] font-semibold tracking-[-0.025em] text-[#111111]"
          >
            International WhatsApp number format examples
          </h2>
          <p className="mt-2 text-[14px] leading-[1.65] text-[#52525B]">
            WhatsApp&apos;s Click to Chat links require full international
            numbers with no{" "}
            <code className="font-mono text-[#111111]">+</code>, spaces,
            brackets, or leading zeros. This generator strips formatting
            automatically—just include the country code.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 text-[13.5px] text-[#3F3F46] sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3.5">
              <p className="font-semibold text-[#111111]">US / Canada (+1)</p>
              <p className="mt-1 font-mono text-xs text-[#52525B] tabular-nums">
                +1 (415) 555-0199 → <strong className="text-[#111111]">14155550199</strong>
              </p>
            </div>
            <div className="rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3.5">
              <p className="font-semibold text-[#111111]">India (+91)</p>
              <p className="mt-1 font-mono text-xs text-[#52525B] tabular-nums">
                +91 98765 43210 → <strong className="text-[#111111]">919876543210</strong>
              </p>
            </div>
            <div className="rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3.5">
              <p className="font-semibold text-[#111111]">United Kingdom (+44)</p>
              <p className="mt-1 font-mono text-xs text-[#52525B] tabular-nums">
                +44 7700 900123 → <strong className="text-[#111111]">447700900123</strong>
              </p>
            </div>
            <div className="rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3.5">
              <p className="font-semibold text-[#111111]">EU / Germany (+49)</p>
              <p className="mt-1 font-mono text-xs text-[#52525B] tabular-nums">
                +49 151 23456789 → <strong className="text-[#111111]">4915123456789</strong>
              </p>
            </div>
          </div>
        </section>

        {/* Cross-links to template pages */}
        <section
          aria-label="Related templates"
          className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <Link
            href="/templates/whatsapp-payment-reminder-messages"
            className="rounded-[22px] border border-black/[0.08] bg-[#D6F7A3] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#28420C]">Templates</p>
            <p className="mt-1 text-[16px] font-semibold text-[#111111]">
              5 polite WhatsApp payment reminder scripts →
            </p>
          </Link>
          <Link
            href="/templates/upi-payment-reminder-message"
            className="rounded-[22px] border border-black/[0.08] bg-[#FFF1A8] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#4B4116]">INR &amp; UPI</p>
            <p className="mt-1 text-[16px] font-semibold text-[#111111]">
              UPI &amp; Razorpay payment reminder messages →
            </p>
          </Link>
          <Link
            href="/templates/invoice-payment-reminder-emails"
            className="rounded-[22px] border border-black/[0.08] bg-[#D9E6FF] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#1E335C]">Email cadence</p>
            <p className="mt-1 text-[16px] font-semibold text-[#111111]">
              8 escalating invoice reminder emails →
            </p>
          </Link>
        </section>

        <section aria-labelledby="tool-faq-heading" className="mt-14">
          <h2
            id="tool-faq-heading"
            className="font-sans text-[26px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[32px]"
          >
            Frequently asked questions
          </h2>
          <div className="mt-6">
            <OpenFaqList items={FAQS} />
          </div>
        </section>
      </article>
    </MarketingShell>
  );
}

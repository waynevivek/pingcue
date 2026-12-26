import Link from "next/link";
import { ArticleMetaBar } from "@/app/components/ArticleMetaBar";
import { CopyableTemplateCard } from "@/app/components/CopyableTemplateCard";
import { EmailReminderGenerator } from "@/app/components/EmailReminderGenerator";
import { JsonLd } from "@/app/components/JsonLd";
import { MarketingShell } from "@/app/components/MarketingShell";
import { OpenFaqList } from "@/app/components/OpenFaqList";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { SEO_CONTENT_LAST_MODIFIED } from "@/lib/seo-routes";
import { getSiteUrl } from "@/lib/site-config";

const PATH = "/templates/wise-paypal-payment-reminder";
const HEADLINE =
  "Wise, PayPal & International Invoice Payment Reminder Email Templates";
const DESCRIPTION =
  "Copy 6 polite Wise, PayPal.Me, and international wire payment reminder emails for cross-border freelance invoices in USD, EUR, and GBP.";

export const metadata = buildPageMetadata({
  title: "Wise & PayPal Payment Reminder Email Templates",
  description: DESCRIPTION,
  path: PATH,
  type: "article",
  publishedTime: SEO_CONTENT_LAST_MODIFIED,
  modifiedTime: SEO_CONTENT_LAST_MODIFIED,
  keywords: [
    "Wise payment reminder email",
    "PayPal payment reminder email template",
    "international freelance invoice follow up",
    "cross border payment follow up email",
    "PayPal.Me payment reminder",
  ],
});

const CROSS_BORDER_TEMPLATES = [
  {
    id: "wise-pre-due",
    offsetLabel: "-3d",
    tone: "Friendly" as const,
    channel: "email" as const,
    title: "3 days before due date — Wise payment request heads-up",
    whenToUse:
      "International bank transfers (ACH, SEPA, Faster Payments, SWIFT) take 1–3 business days to settle. A -3d heads-up helps clients initiate before the deadline.",
    subject: "Heads up — [Project Name] ([Amount] via Wise, due [Due Date])",
    body: `Hi [Client Name],

Quick heads-up that the [Amount] invoice for [Project Name] is due on [Due Date].

Whenever convenient, you can settle directly through this Wise payment link (or via local ACH/SEPA/FPS details on the page):
[Wise Payment Link]

Since cross-border transfers can take 1–2 business days to clear, sharing this a few days early in case it helps with your weekly payment run.

Best,
[Your Name]`,
  },
  {
    id: "paypal-due-today",
    offsetLabel: "0d",
    tone: "Friendly" as const,
    channel: "email" as const,
    title: "Due today — PayPal.Me / PayPal link same-day reminder",
    whenToUse:
      "Clear, short reminder on day 0 with the exact currency so the client does not accidentally send in the wrong currency.",
    subject: "Due today — [Project Name] ([Amount])",
    body: `Hi [Client Name],

Friendly reminder that the [Amount] balance for [Project Name] is due today ([Due Date]).

Here is the PayPal link again for quick checkout (please keep currency set to [USD/EUR/GBP]):
[PayPal Payment Link]

If payment is already on its way, please disregard this note.

Best,
[Your Name]`,
  },
  {
    id: "crossborder-plus-3d",
    offsetLabel: "+3d",
    tone: "Friendly" as const,
    channel: "email" as const,
    title: "3 days overdue — polite check-in accounting for transfer transit",
    whenToUse:
      "International wires sometimes sit in clearing queues. Asking for the transfer confirmation avoids awkward accusations while surfacing real delays.",
    subject: "Checking in — [Project Name] ([Amount], 3 days past due)",
    body: `Hi [Client Name],

Checking in on the [Amount] invoice for [Project Name], which was due on [Due Date].

If your finance team already initiated a Wise or bank transfer, could you reply with the confirmation or reference number so I can watch for it? Otherwise, here is the direct payment link again:
[Payment Link]

Best,
[Your Name]`,
  },
  {
    id: "crossborder-partial",
    offsetLabel: "Partial",
    tone: "Friendly" as const,
    channel: "email" as const,
    title: "Partial payment or short-paid wire — remaining balance check-in",
    whenToUse:
      "Use when a client paid a 50% milestone deposit—or when intermediary wire fees left a clear remaining balance in USD, EUR, or GBP.",
    subject: "Remaining balance — [Remaining Amount] for [Project Name]",
    body: `Hi [Client Name],

Thanks again for the [Amount Paid] transfer received for [Project Name].

This is a quick note on the remaining [Remaining Amount] balance due on [Due Date]. You can clear it directly via the link below:
[Payment Link]

Let me know if you need an updated receipt for your records.

Best,
[Your Name]`,
  },
  {
    id: "crossborder-plus-7d",
    offsetLabel: "+7d",
    tone: "Firm" as const,
    channel: "email" as const,
    title: "7 days overdue — firm follow-up for international clients",
    whenToUse:
      "Clear and businesslike across time zones: request immediate transfer or a confirmed settlement date.",
    subject: "Follow-up — [Amount] for [Project Name] (7 days overdue)",
    body: `Hi [Client Name],

Following up on the [Amount] invoice for [Project Name], now 7 days past the [Due Date] due date.

Please complete payment using the link below, or reply with the exact date the Wise/PayPal transfer is scheduled:
[Payment Link]

Thanks for taking care of this promptly.

Best,
[Your Name]`,
  },
  {
    id: "crossborder-plus-30d",
    offsetLabel: "+30d",
    tone: "Final notice" as const,
    channel: "email" as const,
    title: "30 days overdue — calm final automated notice",
    whenToUse:
      "Unambiguous paper trail for cross-border contracts before pausing ongoing sprints or escalating manually.",
    subject: "Final notice — [Amount] for [Project Name] (30 days overdue)",
    body: `Hi [Client Name],

The [Amount] invoice for [Project Name] (originally due [Due Date]) is now 30 days overdue.

This is my final automated reminder. Please settle the balance today via the link below, or reply today with transfer confirmation:
[Payment Link]

Regards,
[Your Name]`,
  },
] as const;

const FAQS = [
  {
    q: "How long should I wait before following up on a Wise or international wire payment?",
    a: "Send your pre-due heads-up at -3d and a polite due-today note on day 0. If you haven't received payment or a transfer receipt by +3 business days, follow up politely asking whether the transfer is in transit.",
  },
  {
    q: "Does Wise or PayPal.Me send automatic escalating overdue reminders?",
    a: "No. Wise payment requests and PayPal.Me links do not run multi-step escalating email cadences (-3d to +30d) or pause automatically when a client promises a date. PingCue layers automated reminders on top of any Wise, PayPal, or bank link without touching your funds.",
  },
  {
    q: "How do I track invoices across USD, EUR, GBP, and INR without messy FX math?",
    a: "Keep each invoice in its original billed currency. PingCue tracks USD, EUR, GBP, and INR totals separately so partial payments and reminders always show the exact currency your client expects.",
  },
] as const;

export default function WisePaypalPaymentReminderPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "Wise & PayPal Payment Reminders", path: PATH },
  ] as const;

  return (
    <MarketingShell breadcrumbs={breadcrumbs}>
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs, siteUrl)} />
      <JsonLd
        data={buildArticleJsonLd({
          headline: HEADLINE,
          description: DESCRIPTION,
          path: PATH,
          datePublished: SEO_CONTENT_LAST_MODIFIED,
          dateModified: SEO_CONTENT_LAST_MODIFIED,
          siteUrl,
        })}
      />
      <JsonLd data={buildFaqJsonLd(FAQS)} />

      <article>
        <header className="max-w-3xl">
          <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-[#FFD7DC] px-3 py-1 text-xs font-semibold text-[#5C232B]">
            Payment rail · Wise · PayPal · International
          </span>
          <h1 className="mt-4 font-sans text-[32px] font-semibold leading-[1.08] tracking-[-0.04em] text-[#111111] sm:text-[44px]">
            {HEADLINE}
          </h1>
          <ArticleMetaBar
            publishedDate={SEO_CONTENT_LAST_MODIFIED}
            updatedDate={SEO_CONTENT_LAST_MODIFIED}
          />
          <p className="mt-4 text-[16px] leading-[1.65] text-[#52525B] sm:text-[17px]">
            Chasing cross-border freelance invoices adds an extra wrinkle:
            time zones, ACH/SEPA clearing windows, and currency mismatches. Copy
            these 6 polite-to-firm email scripts built for{" "}
            <a
              href="https://wise.com/help/articles/2977976/how-do-i-request-money"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#111111] underline hover:text-[#52525B]"
            >
              Wise payment requests
            </a>
            ,{" "}
            <a
              href="https://www.paypal.com/us/digital-wallet/send-receive-money/paypal-me"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#111111] underline hover:text-[#52525B]"
            >
              PayPal.Me
            </a>
            , and international bank transfers.
          </p>
        </header>

        {/* Rail-preset Email Builder */}
        <div className="mt-8">
          <EmailReminderGenerator
            defaultRail="wise_paypal"
            defaultCurrency="USD"
            headingId="wise-email-generator-heading"
            title="Generate a Wise or PayPal payment reminder email"
            subtitle="Pre-configured for USD, EUR, and GBP cross-border clearing windows—open straight in Gmail or automate the full schedule free."
          />
        </div>

        {/* Clearing window reference */}
        <section
          aria-labelledby="clearing-times-heading"
          className="mt-8 rounded-[24px] border border-black/[0.08] bg-white p-5 sm:p-6"
        >
          <h2
            id="clearing-times-heading"
            className="font-sans text-[19px] font-semibold tracking-[-0.025em] text-[#111111]"
          >
            Typical cross-border clearing windows (so you time reminders right)
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-black/[0.08] text-[#52525B]">
                  <th className="py-2.5 pr-4 font-semibold">Payment Rail</th>
                  <th className="py-2.5 pr-4 font-semibold">Typical Clearing</th>
                  <th className="py-2.5 font-semibold">Best Follow-Up Habit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] text-[#27272A]">
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-[#111111]">
                    PayPal / PayPal.Me
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">
                    Instant
                  </td>
                  <td className="py-2.5">
                    State exact currency (USD/EUR/GBP) in the reminder
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-[#111111]">
                    Wise / SEPA / UK FPS
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">
                    Minutes – 1 business day
                  </td>
                  <td className="py-2.5">
                    Send -3d heads-up; ask for receipt at +3d
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-[#111111]">
                    US ACH / SWIFT wire
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">
                    1 – 4 business days
                  </td>
                  <td className="py-2.5">
                    Pause reminders as soon as client replies with wire proof
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Templates */}
        <section
          aria-labelledby="crossborder-templates-heading"
          className="mt-10 space-y-5"
        >
          <h2
            id="crossborder-templates-heading"
            className="font-sans text-[24px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[28px]"
          >
            Copy-ready Wise &amp; PayPal reminder email templates
          </h2>
          {CROSS_BORDER_TEMPLATES.map((template) => (
            <CopyableTemplateCard
              key={template.id}
              id={template.id}
              title={template.title}
              offsetLabel={template.offsetLabel}
              tone={template.tone}
              channel={template.channel}
              subject={template.subject}
              body={template.body}
              whenToUse={template.whenToUse}
            />
          ))}
        </section>

        {/* Cross-links */}
        <section
          aria-label="Related resources"
          className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Link
            href="/templates/stripe-payment-link-reminder"
            className="rounded-[22px] border border-black/[0.08] bg-[#D9E6FF] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#1E335C]">Stripe rail</p>
            <p className="mt-1 text-[17px] font-semibold text-[#111111]">
              Stripe Payment Link reminder templates →
            </p>
          </Link>
          <Link
            href="/guides/how-to-chase-unpaid-invoices"
            className="rounded-[22px] border border-black/[0.08] bg-[#FFF1A8] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#4B4116]">Full playbook</p>
            <p className="mt-1 text-[17px] font-semibold text-[#111111]">
              Read the 6-step overdue invoice playbook →
            </p>
          </Link>
        </section>

        <section aria-labelledby="crossborder-faq-heading" className="mt-14">
          <h2
            id="crossborder-faq-heading"
            className="font-sans text-[26px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[32px]"
          >
            Wise &amp; PayPal reminder FAQ
          </h2>
          <div className="mt-6">
            <OpenFaqList items={FAQS} />
          </div>
        </section>
      </article>
    </MarketingShell>
  );
}

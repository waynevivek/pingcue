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

const PATH = "/templates/stripe-payment-link-reminder";
const HEADLINE =
  "Stripe Payment Link Reminder Email & WhatsApp Templates for Freelancers";
const DESCRIPTION =
  "Follow up on unpaid Stripe Payment Links without paying 0.4% Stripe Invoicing fees. Copy 6 polite-to-firm email and WhatsApp reminder templates.";

export const metadata = buildPageMetadata({
  title: "Stripe Payment Link Reminder Email Templates",
  description: DESCRIPTION,
  path: PATH,
  type: "article",
  publishedTime: SEO_CONTENT_LAST_MODIFIED,
  modifiedTime: SEO_CONTENT_LAST_MODIFIED,
  keywords: [
    "Stripe payment link reminder",
    "Stripe payment link follow up email",
    "automated reminder for Stripe payment link",
    "chase unpaid Stripe payment link",
    "Stripe payment link vs Stripe Invoicing reminders",
  ],
});

const STRIPE_TEMPLATES = [
  {
    id: "stripe-minus-3d",
    offsetLabel: "-3d",
    tone: "Friendly" as const,
    channel: "email" as const,
    title: "3 days before due date — early Stripe link heads-up",
    whenToUse:
      "Send 3 days before the invoice is due so the client can pay by card, Apple Pay, or ACH before the deadline slips.",
    subject: "Heads up — [Project Name] Stripe payment link due [Due Date] ([Amount])",
    body: `Hi [Client Name],

Quick heads-up that the [Amount] balance for [Project Name] is due on [Due Date].

Whenever convenient, you can settle it in a minute via card or bank transfer using your Stripe checkout link below:
[Stripe Payment Link]

Stripe emails a receipt automatically as soon as payment clears—feel free to reply here if you need a W-9 or company details added.

Best,
[Your Name]`,
  },
  {
    id: "stripe-0d",
    offsetLabel: "0d",
    tone: "Friendly" as const,
    channel: "email" as const,
    title: "Due today — bring the Stripe checkout link back to the top",
    whenToUse:
      "Most clients do not ignore Stripe Payment Links intentionally—the original email simply gets buried. Put the clickable URL front and center.",
    subject: "Due today — [Project Name] ([Amount])",
    body: `Hi [Client Name],

Friendly reminder that the [Amount] invoice for [Project Name] is due today ([Due Date]).

Here is the Stripe payment link again for quick access:
[Stripe Payment Link]

If you've already completed checkout, feel free to ignore this note.

Best,
[Your Name]`,
  },
  {
    id: "stripe-plus-3d",
    offsetLabel: "+3d",
    tone: "Friendly" as const,
    channel: "email" as const,
    title: "3 days overdue — check for card or approval blockers",
    whenToUse:
      "At +3 days, ask gently whether a corporate card limit or finance approval is holding up checkout.",
    subject: "Checking in — [Project Name] ([Amount], 3 days past due)",
    body: `Hi [Client Name],

Checking in on the [Amount] payment for [Project Name], which passed its [Due Date] due date 3 days ago.

You can settle directly via Stripe here:
[Stripe Payment Link]

If your team prefers a bank/ACH transfer instead of card checkout—or if you need me to resend the link to your finance lead—just reply to this email and I'll send it right over.

Best,
[Your Name]`,
  },
  {
    id: "stripe-plus-7d",
    offsetLabel: "+7d",
    tone: "Firm" as const,
    channel: "email" as const,
    title: "7 days overdue — firm follow-up asking for payment or a date",
    whenToUse:
      "Shift from casual check-in to a clear next step: pay via the Stripe link or reply with a confirmed payment date.",
    subject: "Follow-up — [Amount] for [Project Name] (7 days overdue)",
    body: `Hi [Client Name],

Following up on the [Amount] balance for [Project Name], now 7 days past the [Due Date] due date.

Please complete payment via the Stripe link below, or reply with the date payment is scheduled so I can update my notes:
[Stripe Payment Link]

Thanks for taking care of this promptly.

Best,
[Your Name]`,
  },
  {
    id: "stripe-plus-14d-final",
    offsetLabel: "+14d / Final",
    tone: "Final notice" as const,
    channel: "email" as const,
    title: "14–30 days overdue — direct final reminder before pausing work",
    whenToUse:
      "Keep tone calm and factual—avoid blame, and ask for same-day confirmation.",
    subject: "Overdue balance — [Amount] for [Project Name] (action required)",
    body: `Hi [Client Name],

The [Amount] invoice for [Project Name] (originally due [Due Date]) remains unpaid.

Please clear the balance today using the Stripe payment link below, or reply today to confirm when payment will go through:
[Stripe Payment Link]

Regards,
[Your Name]`,
  },
  {
    id: "stripe-whatsapp",
    offsetLabel: "WhatsApp",
    tone: "Friendly" as const,
    channel: "whatsapp" as const,
    title: "Short WhatsApp nudge with Stripe checkout link",
    whenToUse:
      "Use when your client chats on WhatsApp and an email reminder has gone unread for 3+ days.",
    body: `Hi [Client Name], quick nudge on the [Amount] balance for [Project Name] (due [Due Date]). Sharing the Stripe checkout link here for convenience: [Stripe Payment Link]`,
  },
] as const;

const FAQS = [
  {
    q: "Does Stripe send automatic reminders for Stripe Payment Links?",
    a: "No. Standard Stripe Payment Links (buy.stripe.com/...) are standalone checkout URLs and do not have built-in overdue reminder schedules. Stripe only offers automated payment reminders inside Stripe Invoicing, which adds a per-invoice fee (0.4% on Starter or 0.5% on Plus) on top of normal card processing.",
  },
  {
    q: "How do I automate reminders for Stripe Payment Links without Stripe Invoicing fees?",
    a: "Paste your buy.stripe.com payment link, client email, amount, and due date into PingCue. PingCue runs an automated escalating email cadence (-3d, 0d, +3d, +7d, +14d, +30d) with your Reply-To inbox and 1-click Pause—charging 0% of your invoice amount.",
  },
  {
    q: "Should I deactivate a Stripe Payment Link after my client pays?",
    a: "If you created a one-off Payment Link for a specific client quote, deactivate it or mark the invoice Paid in PingCue immediately after checkout so reminders stop and the link cannot be accidentally paid twice.",
  },
  {
    q: "What if my client pays part of a Stripe Payment Link via bank transfer instead?",
    a: "Record the partial amount received in PingCue and paste a fresh link (or bank instructions) for the remaining balance. Subsequent reminders automatically chase only the unpaid remainder.",
  },
  {
    q: "How do Stripe payment notifications and custom order/reference fields work on Payment Links?",
    a: "In Stripe Dashboard → Settings → Emails, you can enable successful payment receipts and merchant notifications, and inside any Stripe Payment Link you can enable Custom fields (such as Invoice # or Order Reference) during checkout. However, those settings only fire after checkout—Stripe still does not send scheduled overdue reminders for unpaid Payment Links.",
  },
] as const;

export default function StripePaymentLinkReminderPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "Stripe Payment Link Reminders", path: PATH },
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
          <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-[#D9E6FF] px-3 py-1 text-xs font-semibold text-[#1E335C]">
            Payment rail · Stripe Payment Links
          </span>
          <h1 className="mt-4 font-sans text-[32px] font-semibold leading-[1.08] tracking-[-0.04em] text-[#111111] sm:text-[44px]">
            {HEADLINE}
          </h1>
          <ArticleMetaBar
            publishedDate={SEO_CONTENT_LAST_MODIFIED}
            updatedDate={SEO_CONTENT_LAST_MODIFIED}
          />
          <p className="mt-4 text-[16px] leading-[1.65] text-[#52525B] sm:text-[17px]">
            Stripe Payment Links are the fastest way for freelancers to collect
            card, Apple Pay, and ACH payments without accounting bloat—but
            Stripe does not automatically follow up if your client forgets to
            click checkout. Use these copy-ready scripts or automate the entire
            schedule in PingCue with 0% transaction fees.
          </p>
        </header>

        {/* Rail-preset Email Builder */}
        <div className="mt-8">
          <EmailReminderGenerator
            defaultRail="stripe"
            defaultCurrency="USD"
            headingId="stripe-email-generator-heading"
            title="Generate a Stripe Payment Link reminder email"
            subtitle="Pre-configured for buy.stripe.com checkout links, corporate card limits, and ACH fallbacks—open in Gmail or automate the full cadence free."
          />
        </div>

        {/* Direct answer box */}
        <section
          aria-labelledby="stripe-gap-heading"
          className="mt-8 rounded-[24px] border border-black/[0.08] bg-white p-5 sm:p-6"
        >
          <h2
            id="stripe-gap-heading"
            className="font-sans text-[19px] font-semibold tracking-[-0.025em] text-[#111111]"
          >
            Why Stripe Payment Links go unpaid (and how to fix it without Stripe
            Invoicing fees)
          </h2>
          <p className="mt-2 text-[14.5px] leading-[1.65] text-[#27272A]">
            Unlike Stripe Invoicing (which adds 0.4%–0.5% per paid invoice),{" "}
            <a
              href="https://docs.stripe.com/payment-links"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#111111] underline hover:text-[#52525B]"
            >
              Stripe Payment Links
            </a>{" "}
            have no due date tracker and send zero follow-up emails. Pairing
            your <code className="font-mono text-[0.9em]">buy.stripe.com</code>{" "}
            URL with a predictable{" "}
            <strong className="font-mono tabular-nums">-3d → +30d</strong>{" "}
            reminder cadence gets invoices paid faster while keeping your Stripe
            fees limited to standard processing.
          </p>
        </section>

        {/* Templates */}
        <section
          aria-labelledby="stripe-templates-heading"
          className="mt-10 space-y-5"
        >
          <h2
            id="stripe-templates-heading"
            className="font-sans text-[24px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[28px]"
          >
            Copy-ready Stripe Payment Link reminder scripts
          </h2>
          {STRIPE_TEMPLATES.map((template) => (
            <CopyableTemplateCard
              key={template.id}
              id={template.id}
              title={template.title}
              offsetLabel={template.offsetLabel}
              tone={template.tone}
              channel={template.channel}
              subject={"subject" in template ? template.subject : undefined}
              body={template.body}
              whenToUse={template.whenToUse}
            />
          ))}
        </section>

        {/* Practical Stripe link hygiene */}
        <section
          aria-labelledby="stripe-checklist-heading"
          className="mt-10 rounded-[24px] border border-black/[0.08] bg-white p-5 sm:p-6"
        >
          <h2
            id="stripe-checklist-heading"
            className="font-sans text-[20px] font-semibold tracking-[-0.025em] text-[#111111]"
          >
            3 Stripe Payment Link checks before sending reminders
          </h2>
          <ul className="mt-4 space-y-2.5 text-[14.5px] leading-[1.65] text-[#27272A]">
            <li>
              <strong className="font-semibold text-[#111111]">
                Enable receipt emails in Stripe:
              </strong>{" "}
              Clients often forward the Stripe receipt directly to their
              bookkeeper; turn on automatic customer receipts in Stripe Settings
              so they do not stall asking for a receipt first.
            </li>
            <li>
              <strong className="font-semibold text-[#111111]">
                Allow ACH / bank debit on invoices above $1,500:
              </strong>{" "}
              Corporate cards sometimes hit per-transaction caps; enabling ACH
              or SEPA inside the Stripe Payment Link removes a common day-+3
              blocker.
            </li>
            <li>
              <strong className="font-semibold text-[#111111]">
                Stop reminders immediately once paid:
              </strong>{" "}
              Mark the invoice Paid (or Pause if the client sends a payment
              date) so no awkward follow-up lands after checkout succeeds.
            </li>
          </ul>
        </section>

        {/* Cross-links */}
        <section
          aria-label="Related payment reminder resources"
          className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Link
            href="/templates/wise-paypal-payment-reminder"
            className="rounded-[22px] border border-black/[0.08] bg-[#FFF1A8] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#4B4116]">
              Cross-border rails
            </p>
            <p className="mt-1 text-[17px] font-semibold text-[#111111]">
              Wise &amp; PayPal payment reminder templates →
            </p>
          </Link>
          <Link
            href="/tools/whatsapp-payment-link-generator"
            className="rounded-[22px] border border-black/[0.08] bg-[#D6F7A3] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#28420C]">Free tool</p>
            <p className="mt-1 text-[17px] font-semibold text-[#111111]">
              Build a WhatsApp wa.me nudge for your Stripe link →
            </p>
          </Link>
        </section>

        <section aria-labelledby="stripe-faq-heading" className="mt-14">
          <h2
            id="stripe-faq-heading"
            className="font-sans text-[26px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[32px]"
          >
            Stripe Payment Link reminder FAQ
          </h2>
          <div className="mt-6">
            <OpenFaqList items={FAQS} />
          </div>
        </section>
      </article>
    </MarketingShell>
  );
}

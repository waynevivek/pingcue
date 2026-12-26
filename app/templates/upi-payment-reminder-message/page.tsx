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

const PATH = "/templates/upi-payment-reminder-message";
const HEADLINE =
  "Polite UPI & Razorpay Payment Reminder Messages for Indian Freelancers (WhatsApp & Email)";
const DESCRIPTION =
  "Copy 6 polite UPI and Razorpay payment reminder messages in INR for WhatsApp and email—covering advances, overdue balances, and UTR confirmations.";

export const metadata = buildPageMetadata({
  title: "UPI & Razorpay Payment Reminder Messages",
  description: DESCRIPTION,
  path: PATH,
  type: "article",
  publishedTime: SEO_CONTENT_LAST_MODIFIED,
  modifiedTime: SEO_CONTENT_LAST_MODIFIED,
  keywords: [
    "UPI payment reminder message",
    "polite payment reminder message WhatsApp",
    "Razorpay payment link reminder",
    "freelance payment follow up message India",
    "overdue payment reminder message in INR",
  ],
});

const UPI_TEMPLATES = [
  {
    id: "upi-pre-due",
    offsetLabel: "-3d",
    tone: "Friendly" as const,
    channel: "whatsapp" as const,
    title: "Early heads-up before due date (WhatsApp)",
    whenToUse:
      "Send 2–3 days before the milestone or monthly retainer is due so the founder or accounts team can clear it in one tap.",
    body: `Hi [Client Name], quick heads-up that ₹[Amount] for [Project Name] is due on [Due Date]. Sharing the Razorpay/UPI link here whenever convenient: [Payment Link] (UPI ID: [yourname@upi]).`,
  },
  {
    id: "upi-due-today",
    offsetLabel: "0d",
    tone: "Friendly" as const,
    channel: "whatsapp" as const,
    title: "Due-today polite WhatsApp nudge",
    whenToUse:
      "Keep it to two lines so it fits cleanly inside a phone notification without feeling pushy.",
    body: `Hi [Client Name], gentle reminder that ₹[Amount] for [Project Name] is due today ([Due Date]). Payment link: [Payment Link] — please share the UTR/screenshot once done.`,
  },
  {
    id: "upi-plus-3d",
    offsetLabel: "+3d",
    tone: "Friendly" as const,
    channel: "whatsapp" as const,
    title: "3 days overdue — warm check-in (with UPI limit option)",
    whenToUse:
      "Indian UPI apps cap daily transfers at ₹1,00,000 for most accounts. Offering NEFT/IMPS or a split transfer removes silent delays on larger invoices.",
    body: `Hi [Client Name], checking in on ₹[Amount] for [Project Name] (due [Due Date]). Here is the Razorpay/UPI link again: [Payment Link]. Happy to share NEFT/IMPS details if the amount exceeds your daily UPI limit.`,
  },
  {
    id: "upi-partial-balance",
    offsetLabel: "Partial",
    tone: "Friendly" as const,
    channel: "whatsapp" as const,
    title: "After 50% advance — remaining balance follow-up",
    whenToUse:
      "Acknowledge the advance payment first and reference only the exact remaining balance in INR.",
    body: `Hi [Client Name], thanks again for the ₹[Advance Paid] advance on [Project Name]. Sharing the link for the remaining ₹[Remaining Balance] balance due [Due Date]: [Payment Link]`,
  },
  {
    id: "upi-plus-7d-email",
    offsetLabel: "+7d",
    tone: "Firm" as const,
    channel: "email" as const,
    title: "7 days overdue — professional email follow-up (with TDS/accounts check)",
    whenToUse:
      "When a WhatsApp message goes unread past a week, move to email with a clear subject line and CC accounts if needed.",
    subject: "Follow-up — ₹[Amount] for [Project Name] (7 days past due)",
    body: `Hi [Client Name],

Following up on the ₹[Amount] balance for [Project Name], which was due on [Due Date] (now 7 days overdue).

You can settle directly via Razorpay/UPI using the link below, or reply with the scheduled NEFT/IMPS transfer date (and let me know if TDS is being deducted so I can match the final credit):
[Payment Link]

Thanks for taking care of this promptly.

Best,
[Your Name]`,
  },
  {
    id: "upi-plus-30d",
    offsetLabel: "+30d",
    tone: "Final notice" as const,
    channel: "whatsapp" as const,
    title: "30 days overdue — calm final check-in",
    whenToUse:
      "Direct, respectful, and completely free of anger—sets a clear boundary before pausing ongoing deliverables.",
    body: `Hi [Client Name], final check-in that ₹[Amount] for [Project Name] (due [Due Date]) is now 30 days overdue. Please clear the balance via [Payment Link] or confirm the NEFT/UPI transfer date today.`,
  },
] as const;

const FAQS = [
  {
    q: "How do I ask an Indian client for UPI payment on WhatsApp without sounding rude?",
    a: "Keep the message to 2–3 short lines during weekday business hours (10 AM–6 PM IST), state the exact ₹ amount and project name, include your clickable Razorpay or UPI details inside the message, and end with a light 'please share the screenshot/UTR once done' rather than repeated '??' pings.",
  },
  {
    q: "What if my freelance invoice is above the ₹1,00,000 daily UPI transfer limit?",
    a: "Mention NEFT/IMPS or offer a two-part transfer right inside your +3d reminder. You can track the first installment as a partial payment in PingCue so the remaining balance automatically updates in subsequent reminders.",
  },
  {
    q: "Can PingCue track INR invoices alongside USD or EUR clients?",
    a: "Yes. PingCue tracks INR, USD, EUR, and GBP separately in your dashboard without forced FX conversion, works with Razorpay payment links or bank/UPI instructions, and builds 1-click prefilled WhatsApp nudges for +91 numbers automatically.",
  },
] as const;

export default function UpiPaymentReminderMessagePage() {
  const siteUrl = getSiteUrl();
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "UPI & Razorpay Payment Reminders", path: PATH },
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
          <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-[#FFF1A8] px-3 py-1 text-xs font-semibold text-[#4B4116]">
            Payment rail · INR · UPI &amp; Razorpay
          </span>
          <h1 className="mt-4 font-sans text-[32px] font-semibold leading-[1.08] tracking-[-0.04em] text-[#111111] sm:text-[44px]">
            {HEADLINE}
          </h1>
          <ArticleMetaBar
            publishedDate={SEO_CONTENT_LAST_MODIFIED}
            updatedDate={SEO_CONTENT_LAST_MODIFIED}
          />
          <p className="mt-4 text-[16px] leading-[1.65] text-[#52525B] sm:text-[17px]">
            Most online &ldquo;UPI payment reminder&rdquo; scripts read like
            automated bank recovery notices. If you are a freelance designer,
            developer, marketer, or solo studio billing Indian clients in{" "}
            <strong className="font-mono text-[#111111]">INR</strong> via
            Razorpay links, UPI, or IMPS, use these respectful scripts to get
            paid faster without straining client goodwill.
          </p>
        </header>

        {/* Rail-preset Email Builder */}
        <div className="mt-8">
          <EmailReminderGenerator
            defaultRail="upi"
            defaultCurrency="INR"
            headingId="upi-email-generator-heading"
            title="Generate a polite INR / UPI or Razorpay payment reminder email"
            subtitle="Pre-configured in INR with UTR confirmation, ₹1L daily UPI limit fallback, and TDS wording—open in Gmail or automate the cadence free."
          />
        </div>

        {/* Practical India freelance notes */}
        <section
          aria-labelledby="upi-tips-heading"
          className="mt-8 rounded-[24px] border border-black/[0.08] bg-white p-5 sm:p-6"
        >
          <h2
            id="upi-tips-heading"
            className="font-sans text-[19px] font-semibold tracking-[-0.025em] text-[#111111]"
          >
            3 things that speed up INR client payments
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 text-[14px] leading-[1.6] text-[#27272A] sm:grid-cols-3">
            <li className="rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-4">
              <strong className="block font-semibold text-[#111111]">
                Include link + UPI ID together
              </strong>
              Some clients prefer tapping a Razorpay link; others pay faster via
              GPay/PhonePe using your plain UPI ID. Give both in one line.
            </li>
            <li className="rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-4">
              <strong className="block font-semibold text-[#111111]">
                Account for the ₹1L UPI cap
              </strong>
              On invoices above ₹1,00,000, proactively mention NEFT/IMPS or a
              split payment so the client doesn&apos;t postpone paying.
            </li>
            <li className="rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-4">
              <strong className="block font-semibold text-[#111111]">
                Confirm TDS early
              </strong>
              For B2B retainers, asking if TDS applies (typically 10% under 194J)
              avoids confusion when the credited amount is slightly lower.
            </li>
          </ul>
        </section>

        {/* Templates */}
        <section
          aria-labelledby="upi-templates-heading"
          className="mt-10 space-y-5"
        >
          <h2
            id="upi-templates-heading"
            className="font-sans text-[24px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[28px]"
          >
            Copy-ready UPI &amp; Razorpay payment reminder templates
          </h2>
          {UPI_TEMPLATES.map((template) => (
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

        {/* Cross-links */}
        <section
          aria-label="Related resources"
          className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Link
            href="/tools/whatsapp-payment-link-generator"
            className="rounded-[22px] border border-black/[0.08] bg-[#D6F7A3] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#28420C]">Free tool</p>
            <p className="mt-1 text-[17px] font-semibold text-[#111111]">
              Generate a +91 prefilled wa.me reminder link →
            </p>
          </Link>
          <Link
            href="/templates/invoice-payment-reminder-emails"
            className="rounded-[22px] border border-black/[0.08] bg-[#D9E6FF] p-5 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <p className="text-xs font-semibold text-[#1E335C]">Email cadence</p>
            <p className="mt-1 text-[17px] font-semibold text-[#111111]">
              Copy all 8 escalating invoice reminder emails →
            </p>
          </Link>
        </section>

        <section aria-labelledby="upi-faq-heading" className="mt-14">
          <h2
            id="upi-faq-heading"
            className="font-sans text-[26px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[32px]"
          >
            UPI &amp; Razorpay reminder FAQ
          </h2>
          <div className="mt-6">
            <OpenFaqList items={FAQS} />
          </div>
        </section>
      </article>
    </MarketingShell>
  );
}

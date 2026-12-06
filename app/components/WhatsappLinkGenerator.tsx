"use client";

import { useMemo, useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, ShieldCheck } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import {
  buildWaMeUrl,
  buildWhatsappReminderMessage,
  CURRENCY_CONFIG,
  normalizeWhatsappNumber,
  sanitizePaymentLink,
  WHATSAPP_STAGE_PRESETS,
  type GeneratorCurrency,
  type GeneratorStageId,
  type GeneratorTone,
} from "@/lib/whatsapp-generator";

const CURRENCIES: readonly GeneratorCurrency[] = ["USD", "EUR", "GBP", "INR"];

function stagePillClasses(tone: GeneratorTone, active: boolean): string {
  if (!active) {
    return "border-black/[0.08] bg-[#FAFAFA] text-[#52525B] hover:border-black/20 hover:text-[#111111]";
  }
  if (tone === "Firm") {
    return "border-[#FDE047] bg-[#FEF08A] text-[#713F12]";
  }
  if (tone === "Final notice") {
    return "border-[#FECDD3] bg-[#FFE4E6] text-[#9F1239]";
  }
  return "border-[#BBF7D0] bg-[#DCFCE7] text-[#14532D]";
}

export function WhatsappLinkGenerator({
  defaultCurrency = "USD",
  headingId = "wame-generator-heading",
}: {
  defaultCurrency?: GeneratorCurrency;
  headingId?: string;
}) {
  const [clientName, setClientName] = useState("Maya");
  const [phone, setPhone] = useState("+1 415 555 0199");
  const [currency, setCurrency] = useState<GeneratorCurrency>(defaultCurrency);
  const [amount, setAmount] = useState(
    CURRENCY_CONFIG[defaultCurrency].sampleAmount
  );
  const [projectName, setProjectName] = useState("Brand Sprint");
  const [dueDateLabel, setDueDateLabel] = useState("Dec 10");
  const [paymentLink, setPaymentLink] = useState(
    "https://buy.stripe.com/test-link"
  );
  const [senderName, setSenderName] = useState("");
  const [stage, setStage] = useState<GeneratorStageId>("due");
  const [copiedTarget, setCopiedTarget] = useState<"url" | "message" | null>(
    null
  );

  const normalizedPhone = useMemo(() => normalizeWhatsappNumber(phone), [phone]);
  const sanitizedLink = useMemo(
    () => sanitizePaymentLink(paymentLink),
    [paymentLink]
  );

  const activePreset =
    WHATSAPP_STAGE_PRESETS.find((preset) => preset.id === stage) ??
    WHATSAPP_STAGE_PRESETS[1];

  const message = useMemo(
    () =>
      buildWhatsappReminderMessage({
        clientName,
        projectName,
        amount,
        currency,
        dueDateLabel,
        paymentLink,
        stage,
        senderName,
      }),
    [
      clientName,
      projectName,
      amount,
      currency,
      dueDateLabel,
      paymentLink,
      stage,
      senderName,
    ]
  );

  const waUrl = useMemo(
    () =>
      normalizedPhone.isValid
        ? buildWaMeUrl(normalizedPhone.digits, message)
        : null,
    [normalizedPhone, message]
  );

  function handleCurrencyChange(next: GeneratorCurrency) {
    const prevSample = CURRENCY_CONFIG[currency].sampleAmount;
    setCurrency(next);
    if (amount === prevSample) {
      setAmount(CURRENCY_CONFIG[next].sampleAmount);
    }
  }

  async function handleCopy(target: "url" | "message") {
    const text = target === "url" ? waUrl : message;
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      trackEvent("wame_link_copy", {
        target,
        stage,
        currency,
        hasLink: Boolean(sanitizedLink.url),
      });
      window.setTimeout(() => {
        setCopiedTarget((current) => (current === target ? null : current));
      }, 2200);
    } catch {
      setCopiedTarget(null);
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-[28px] border border-black/[0.08] bg-white p-5 shadow-[0_16px_42px_-26px_rgba(15,23,42,0.18)] sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-[11.5px] font-semibold text-[#14532D]">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Free interactive generator · No API needed</span>
          </span>
          <h2
            id={headingId}
            className="mt-3 font-sans text-[22px] font-semibold leading-tight tracking-[-0.03em] text-[#111111] sm:text-[26px]"
          >
            Build a prefilled WhatsApp payment reminder link
          </h2>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-[1.6] text-[#52525B]">
            Customize the invoice details below to generate an instant{" "}
            <code className="rounded bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[12.5px] text-[#111111]">
              wa.me
            </code>{" "}
            URL with polite escalation wording and your direct payment link.
          </p>
        </div>
      </div>

      {/* Stage / Tone selector (One-Way Escalation Rule) */}
      <div className="mt-6">
        <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#52525B]">
          1. Pick reminder stage
        </span>
        <div
          role="radiogroup"
          aria-label="Reminder tone and stage"
          className="mt-2.5 flex flex-wrap gap-2"
        >
          {WHATSAPP_STAGE_PRESETS.map((preset) => {
            const active = preset.id === stage;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setStage(preset.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                  stagePillClasses(preset.tone, active)
                )}
              >
                <span className="font-mono tabular-nums">{preset.offsetLabel}</span>
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-[#52525B]">{activePreset.description}</p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form controls */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wa-client-name"
                className="block text-xs font-semibold text-[#111111]"
              >
                Client first name
              </label>
              <input
                id="wa-client-name"
                type="text"
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
                placeholder="Maya"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>

            <div>
              <label
                htmlFor="wa-client-phone"
                className="block text-xs font-semibold text-[#111111]"
              >
                Client WhatsApp number
              </label>
              <input
                id="wa-client-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+1 415 555 0199"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 font-mono text-sm tabular-nums text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
              {normalizedPhone.isValid ? (
                <p className="mt-1 font-mono text-[11.5px] text-[#14532D] tabular-nums">
                  Normalized: wa.me/{normalizedPhone.digits}
                </p>
              ) : (
                <p className="mt-1 text-[11.5px] text-[#9F1239]">
                  {normalizedPhone.hint}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <span className="block text-xs font-semibold text-[#111111]">
                Currency
              </span>
              <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-xl border border-black/12 bg-[#FAFAFA] p-1">
                {CURRENCIES.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleCurrencyChange(code)}
                    className={cn(
                      "h-9 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                      currency === code
                        ? "bg-[#111111] text-white"
                        : "text-[#52525B] hover:bg-white hover:text-[#111111]"
                    )}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="wa-amount"
                className="block text-xs font-semibold text-[#111111]"
              >
                Amount due
              </label>
              <input
                id="wa-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={CURRENCY_CONFIG[currency].sampleAmount}
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 font-mono text-sm tabular-nums text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="wa-due-date"
                className="block text-xs font-semibold text-[#111111]"
              >
                Due date
              </label>
              <input
                id="wa-due-date"
                type="text"
                value={dueDateLabel}
                onChange={(event) => setDueDateLabel(event.target.value)}
                placeholder="Dec 10"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wa-project"
                className="block text-xs font-semibold text-[#111111]"
              >
                Project or invoice title
              </label>
              <input
                id="wa-project"
                type="text"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                placeholder="Brand Sprint"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>

            <div>
              <label
                htmlFor="wa-sender"
                className="block text-xs font-semibold text-[#111111]"
              >
                Your name{" "}
                <span className="font-normal text-[#71717A]">(optional)</span>
              </label>
              <input
                id="wa-sender"
                type="text"
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
                placeholder="Alex"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="wa-payment-link"
              className="block text-xs font-semibold text-[#111111]"
            >
              Payment link{" "}
              <span className="font-normal text-[#71717A]">
                (Stripe, Wise, PayPal, Razorpay, UPI, or bank instructions)
              </span>
            </label>
            <input
              id="wa-payment-link"
              type="url"
              value={paymentLink}
              onChange={(event) => setPaymentLink(event.target.value)}
              placeholder="https://buy.stripe.com/..."
              className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 font-mono text-xs text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
            />
            {sanitizedLink.error && (
              <p className="mt-1 text-[11.5px] text-[#9F1239]">
                {sanitizedLink.error}
              </p>
            )}
          </div>
        </div>

        {/* Live preview + actions */}
        <div className="flex flex-col justify-between rounded-[22px] border border-black/[0.08] bg-[#FAFAFA] p-4 sm:p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#52525B]">
                Live WhatsApp preview
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                  stagePillClasses(activePreset.tone, true)
                )}
              >
                {activePreset.tone}
              </span>
            </div>

            <div className="mt-3 rounded-2xl rounded-tl-sm border border-[#BBF7D0] bg-[#DCFCE7] p-4 text-[14px] leading-[1.6] text-[#111111] shadow-[0_6px_18px_-14px_rgba(20,83,45,0.4)]">
              <p className="whitespace-pre-wrap break-words">{message}</p>
            </div>

            <div className="mt-4">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#52525B]">
                Generated wa.me URL
              </span>
              <div className="mt-1.5 max-h-24 overflow-y-auto rounded-xl border border-black/[0.07] bg-white p-3">
                <code className="block break-all font-mono text-[11.5px] leading-relaxed text-[#27272A]">
                  {waUrl ??
                    "Enter a valid phone number with country code to generate your clickable wa.me URL."}
                </code>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("wame_link_open", {
                    stage,
                    currency,
                    hasLink: Boolean(sanitizedLink.url),
                  })
                }
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-5 text-sm font-semibold text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#262626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 motion-reduce:hover:translate-y-0"
              >
                <span>Open prefilled chat in WhatsApp</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#E4E4E7] px-5 text-sm font-semibold text-[#71717A]"
              >
                <span>Enter phone number to open WhatsApp</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!waUrl}
                onClick={() => handleCopy("url")}
                className={cn(
                  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                  !waUrl
                    ? "cursor-not-allowed border-black/[0.06] bg-[#F4F4F5] text-[#A1A1AA]"
                    : copiedTarget === "url"
                      ? "cursor-pointer border-[#14532D]/20 bg-[#DCFCE7] text-[#14532D]"
                      : "cursor-pointer border-black/10 bg-white text-[#111111] hover:bg-[#F4F4F5]"
                )}
              >
                {copiedTarget === "url" ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy wa.me URL</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleCopy("message")}
                className={cn(
                  "inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                  copiedTarget === "message"
                    ? "border-[#14532D]/20 bg-[#DCFCE7] text-[#14532D]"
                    : "border-black/10 bg-white text-[#111111] hover:bg-[#F4F4F5]"
                )}
              >
                {copiedTarget === "message" ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Text copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy message</span>
                  </>
                )}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-[11.5px] text-[#52525B]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#14532D]" aria-hidden="true" />
              <span>Runs 100% locally in your browser — nothing is stored or sent.</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

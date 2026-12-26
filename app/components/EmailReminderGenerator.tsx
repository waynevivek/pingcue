"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  addDaysIsoDate,
  buildEmailReminderDraft,
  buildGmailComposeUrl,
  buildMailtoUrl,
  buildPrefilledNewInvoicePath,
  buildRemainingCadencePreview,
  CURRENCY_CONFIG,
  EMAIL_STAGE_PRESETS,
  PAYMENT_RAIL_PRESETS,
  suggestStageForDueDate,
  type EmailStageId,
  type PaymentRailId,
  type RelationshipWarmth,
} from "@/lib/email-generator";
import { cn } from "@/lib/utils";
import {
  sanitizePaymentLink,
  type GeneratorCurrency,
  type GeneratorTone,
} from "@/lib/whatsapp-generator";

const CURRENCIES: readonly GeneratorCurrency[] = ["USD", "EUR", "GBP", "INR"];
const FALLBACK_DUE_DATE_ISO = "2026-12-19";

function subscribeNoop(): () => void {
  return () => {};
}

function getClientTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getServerTodayIso(): string | null {
  return null;
}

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

function toneDotClass(tone: GeneratorTone): string {
  if (tone === "Firm") return "bg-[#EAB308]";
  if (tone === "Final notice") return "bg-[#F43F5E]";
  return "bg-[#22C55E]";
}

export function EmailReminderGenerator({
  defaultRail = "general",
  defaultCurrency,
  headingId = "email-reminder-generator-heading",
  title = "Build your overdue invoice reminder email & escalation cadence",
  subtitle = "Fill in the unpaid invoice details below for a ready-to-send email, 1-click Gmail compose, and an automatic follow-up schedule.",
}: {
  defaultRail?: PaymentRailId;
  defaultCurrency?: GeneratorCurrency;
  headingId?: string;
  title?: string;
  subtitle?: string;
}) {
  const initialRailPreset =
    PAYMENT_RAIL_PRESETS.find((item) => item.id === defaultRail) ??
    PAYMENT_RAIL_PRESETS[0];
  const resolvedCurrency = defaultCurrency ?? initialRailPreset.defaultCurrency;

  const [rail, setRail] = useState<PaymentRailId>(defaultRail);
  const [warmth, setWarmth] = useState<RelationshipWarmth>("warm");
  const [stage, setStage] = useState<EmailStageId>("overdue_7");
  const [clientName, setClientName] = useState("Maya");
  const [clientEmail, setClientEmail] = useState("");
  const [projectName, setProjectName] = useState("Website Redesign — Milestone 2");
  const [currency, setCurrency] = useState<GeneratorCurrency>(resolvedCurrency);
  const [amount, setAmount] = useState(
    CURRENCY_CONFIG[resolvedCurrency].sampleAmount
  );
  const [dueDateOverride, setDueDateOverride] = useState<string | null>(null);
  const todayIso = useSyncExternalStore(
    subscribeNoop,
    getClientTodayIso,
    getServerTodayIso
  );
  const dueDateIso =
    dueDateOverride ??
    (todayIso ? (addDaysIsoDate(todayIso, -7) ?? FALLBACK_DUE_DATE_ISO) : FALLBACK_DUE_DATE_ISO);
  const [paymentLink, setPaymentLink] = useState(initialRailPreset.sampleLink);
  const [senderName, setSenderName] = useState("");
  const [copiedTarget, setCopiedTarget] = useState<"full" | "subject" | null>(
    null
  );

  const activeRailPreset =
    PAYMENT_RAIL_PRESETS.find((item) => item.id === rail) ??
    PAYMENT_RAIL_PRESETS[0];
  const activeStagePreset =
    EMAIL_STAGE_PRESETS.find((item) => item.id === stage) ??
    EMAIL_STAGE_PRESETS[3];

  const sanitizedLink = useMemo(
    () => sanitizePaymentLink(paymentLink),
    [paymentLink]
  );

  const stageSuggestion = useMemo(
    () => (todayIso ? suggestStageForDueDate(dueDateIso, todayIso) : null),
    [dueDateIso, todayIso]
  );

  const suggestedPreset = stageSuggestion
    ? EMAIL_STAGE_PRESETS.find((item) => item.id === stageSuggestion.stage) ??
      null
    : null;

  const draft = useMemo(
    () =>
      buildEmailReminderDraft({
        clientName,
        clientEmail,
        projectName,
        amount,
        currency,
        dueDateIso,
        paymentLink,
        senderName,
        stage,
        rail,
        warmth,
      }),
    [
      clientName,
      clientEmail,
      projectName,
      amount,
      currency,
      dueDateIso,
      paymentLink,
      senderName,
      stage,
      rail,
      warmth,
    ]
  );

  const remainingCadence = useMemo(
    () => buildRemainingCadencePreview(dueDateIso, stage),
    [dueDateIso, stage]
  );

  const gmailUrl = useMemo(
    () =>
      buildGmailComposeUrl({
        to: clientEmail,
        subject: draft.subject,
        body: draft.body,
      }),
    [clientEmail, draft.subject, draft.body]
  );

  const mailtoUrl = useMemo(
    () =>
      buildMailtoUrl({
        to: clientEmail,
        subject: draft.subject,
        body: draft.body,
      }),
    [clientEmail, draft.subject, draft.body]
  );

  const automateHref = useMemo(
    () =>
      buildPrefilledNewInvoicePath({
        projectName,
        clientName,
        clientEmail,
        currency,
        amount,
        dueDateIso,
        paymentLink,
      }),
    [
      projectName,
      clientName,
      clientEmail,
      currency,
      amount,
      dueDateIso,
      paymentLink,
    ]
  );

  function handleRailChange(nextRail: PaymentRailId) {
    const prevPreset = activeRailPreset;
    const nextPreset =
      PAYMENT_RAIL_PRESETS.find((item) => item.id === nextRail) ??
      PAYMENT_RAIL_PRESETS[0];
    setRail(nextRail);

    if (paymentLink === prevPreset.sampleLink) {
      setPaymentLink(nextPreset.sampleLink);
    }
    if (
      nextRail === "upi" &&
      currency === "USD" &&
      amount === CURRENCY_CONFIG.USD.sampleAmount
    ) {
      setCurrency("INR");
      setAmount(CURRENCY_CONFIG.INR.sampleAmount);
    } else if (
      prevPreset.id === "upi" &&
      nextRail !== "upi" &&
      currency === "INR" &&
      amount === CURRENCY_CONFIG.INR.sampleAmount
    ) {
      setCurrency("USD");
      setAmount(CURRENCY_CONFIG.USD.sampleAmount);
    }
  }

  function handleCurrencyChange(next: GeneratorCurrency) {
    const prevSample = CURRENCY_CONFIG[currency].sampleAmount;
    setCurrency(next);
    if (amount === prevSample) {
      setAmount(CURRENCY_CONFIG[next].sampleAmount);
    }
  }

  async function handleCopy(target: "full" | "subject") {
    const text =
      target === "subject"
        ? draft.subject
        : `Subject: ${draft.subject}\n\n${draft.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      trackEvent("email_generator_copy", {
        target,
        rail,
        stage,
        warmth,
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

  const showSuggestionChip = Boolean(
    stageSuggestion &&
      suggestedPreset &&
      stage !== "partial" &&
      stageSuggestion.stage !== stage
  );

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-[28px] border border-black/[0.08] bg-white p-5 shadow-[0_16px_42px_-26px_rgba(15,23,42,0.18)] sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE047] bg-[#FFF1A8] px-3 py-1 text-[11.5px] font-semibold text-[#4B4116]">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Free interactive generator · No sign-up required</span>
          </span>
          <h2
            id={headingId}
            className="mt-3 font-sans text-[22px] font-semibold leading-tight tracking-[-0.03em] text-[#111111] sm:text-[26px]"
          >
            {title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-[1.6] text-[#52525B]">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Step 1: Rail + Warmth */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#52525B]">
            1. Payment rail preset
          </span>
          <div
            role="radiogroup"
            aria-label="Payment rail preset"
            className="mt-2 flex flex-wrap gap-2"
          >
            {PAYMENT_RAIL_PRESETS.map((preset) => {
              const active = preset.id === rail;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleRailChange(preset.id)}
                  className={cn(
                    "inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                    active
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-black/[0.08] bg-[#FAFAFA] text-[#52525B] hover:border-black/20 hover:text-[#111111]"
                  )}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#52525B]">
            2. Client relationship tone
          </span>
          <div
            role="radiogroup"
            aria-label="Client relationship tone"
            className="mt-2 inline-grid w-full grid-cols-2 gap-1 rounded-full border border-black/[0.08] bg-[#F4F4F5] p-1"
          >
            {(
              [
                { id: "warm", label: "Warm repeat client" },
                { id: "direct", label: "Direct / ghosted" },
              ] as const
            ).map((opt) => {
              const active = warmth === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setWarmth(opt.id)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                    active
                      ? "bg-white text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                      : "text-[#52525B] hover:text-[#111111]"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step 3: Stage selector */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#52525B]">
            3. Pick escalation stage
          </span>
          {showSuggestionChip && suggestedPreset && stageSuggestion && (
            <button
              type="button"
              onClick={() => setStage(stageSuggestion.stage)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-[11.5px] font-semibold text-[#14532D] transition-colors hover:bg-[#BBF7D0] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>
                {stageSuggestion.daysDelta > 0
                  ? `${stageSuggestion.daysDelta}d overdue`
                  : stageSuggestion.daysDelta === 0
                    ? "Due today"
                    : `Due in ${Math.abs(stageSuggestion.daysDelta)}d`}{" "}
                → Apply {suggestedPreset.offsetLabel} ({suggestedPreset.tone})
              </span>
            </button>
          )}
        </div>
        <div
          role="radiogroup"
          aria-label="Email reminder stage"
          className="mt-2 flex flex-wrap gap-2"
        >
          {EMAIL_STAGE_PRESETS.map((preset) => {
            const active = preset.id === stage;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setStage(preset.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                  stagePillClasses(preset.tone, active)
                )}
              >
                <span className="font-mono tabular-nums">
                  {preset.offsetLabel}
                </span>
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-[#52525B]">
          {activeStagePreset.description}
        </p>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Invoice details */}
        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="em-client-name"
                className="block text-xs font-semibold text-[#111111]"
              >
                Client name
              </label>
              <input
                id="em-client-name"
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Maya Lin"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>

            <div>
              <label
                htmlFor="em-client-email"
                className="block text-xs font-semibold text-[#111111]"
              >
                Client email{" "}
                <span className="font-normal text-[#71717A]">(optional)</span>
              </label>
              <input
                id="em-client-email"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="maya@northstar.co"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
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
                htmlFor="em-amount"
                className="block text-xs font-semibold text-[#111111]"
              >
                Amount due
              </label>
              <input
                id="em-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={CURRENCY_CONFIG[currency].sampleAmount}
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 font-mono text-sm tabular-nums text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="em-due-date"
                className="block text-xs font-semibold text-[#111111]"
              >
                Due date
              </label>
              <input
                id="em-due-date"
                type="date"
                value={dueDateIso}
                onChange={(e) => setDueDateOverride(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-2.5 font-mono text-xs tabular-nums text-[#111111] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="em-project"
                className="block text-xs font-semibold text-[#111111]"
              >
                Project or invoice title
              </label>
              <input
                id="em-project"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Website Redesign — Milestone 2"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>

            <div>
              <label
                htmlFor="em-sender"
                className="block text-xs font-semibold text-[#111111]"
              >
                Your name{" "}
                <span className="font-normal text-[#71717A]">(optional)</span>
              </label>
              <input
                id="em-sender"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Alex Rivera"
                className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 text-sm text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="em-payment-link"
              className="block text-xs font-semibold text-[#111111]"
            >
              Payment link{" "}
              <span className="font-normal text-[#71717A]">
                ({activeRailPreset.label})
              </span>
            </label>
            <input
              id="em-payment-link"
              type="url"
              value={paymentLink}
              onChange={(e) => setPaymentLink(e.target.value)}
              placeholder={activeRailPreset.placeholderLink}
              className="mt-1.5 h-11 w-full rounded-xl border border-black/12 bg-[#FAFAFA] px-3.5 font-mono text-xs text-[#111111] placeholder:text-[#A1A1AA] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
            />
            {sanitizedLink.error && (
              <p className="mt-1 text-[11.5px] text-[#9F1239]">
                {sanitizedLink.error}
              </p>
            )}
          </div>

          {/* Remaining Escalation Cadence Preview */}
          <div className="rounded-2xl border border-black/[0.08] bg-[#FAFAFA] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                <CalendarClock className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
                <span>Next automatic follow-ups if unpaid</span>
              </span>
              <span className="font-mono text-[11px] font-medium text-[#52525B]">
                Stops when paid
              </span>
            </div>
            <ol className="mt-3 space-y-2">
              {remainingCadence.map((step) => (
                <li
                  key={step.offsetLabel}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/[0.06] bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        toneDotClass(step.tone)
                      )}
                    />
                    <span className="font-mono font-semibold text-[#111111] tabular-nums">
                      {step.offsetLabel}
                    </span>
                    <span className="text-[#3F3F46]">{step.summary}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#52525B] tabular-nums">
                    {step.scheduledDateLabel}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Right: Live Email Preview + Actions + Zero-Retype Bridge */}
        <div className="flex flex-col justify-between gap-4 rounded-[22px] border border-black/[0.08] bg-[#FAFAFA] p-4 sm:p-5 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#52525B]">
                Email #1 ready to send
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                  stagePillClasses(draft.tone, true)
                )}
              >
                {activeStagePreset.offsetLabel} · {draft.tone}
              </span>
            </div>

            <div className="mt-3 overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-[0_8px_22px_-16px_rgba(15,23,42,0.22)]">
              <div className="border-b border-black/[0.06] bg-[#FAFAFA] px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#52525B]">Subject: </span>
                <span className="font-semibold text-[#111111]">
                  {draft.subject}
                </span>
              </div>
              <pre className="max-h-[300px] overflow-y-auto whitespace-pre-wrap break-words px-4 py-3.5 font-sans text-[13.5px] leading-[1.65] text-[#27272A]">
                {draft.body}
              </pre>
            </div>

            {/* Instant Send / Copy Controls */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={gmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("email_generator_open", {
                    channel: "gmail",
                    rail,
                    stage,
                    warmth,
                    currency,
                  })
                }
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-semibold text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#262626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 motion-reduce:hover:translate-y-0"
              >
                <span>Open in Gmail</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <a
                href={mailtoUrl}
                onClick={() =>
                  trackEvent("email_generator_open", {
                    channel: "mailto",
                    rail,
                    stage,
                    warmth,
                    currency,
                  })
                }
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-black/12 bg-white px-4 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open in Mail app</span>
              </a>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCopy("full")}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                  copiedTarget === "full"
                    ? "border-[#14532D]/20 bg-[#DCFCE7] text-[#14532D]"
                    : "border-black/10 bg-white text-[#111111] hover:bg-[#F4F4F5]"
                )}
              >
                {copiedTarget === "full" ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy full email</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleCopy("subject")}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                  copiedTarget === "subject"
                    ? "border-[#14532D]/20 bg-[#DCFCE7] text-[#14532D]"
                    : "border-black/10 bg-white text-[#111111] hover:bg-[#F4F4F5]"
                )}
              >
                {copiedTarget === "subject" ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Subject copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy subject</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Zero-Retype Upgrade Bridge */}
          <div className="rounded-2xl border border-[#111111]/12 bg-[#D6F7A3] p-4">
            <p className="text-xs font-semibold text-[#111111]">
              Don&apos;t want to remember follow-up #2, #3, and #4?
            </p>
            <p className="mt-1 text-[12.5px] leading-[1.55] text-[#28420C]">
              Keep everything you just typed. PingCue runs the full escalating
              schedule automatically with your Reply-To inbox and 1-click Pause
              — free for your first active invoice, no card needed.
            </p>
            <Link
              href={automateHref}
              onClick={() =>
                trackEvent("email_generator_automate", {
                  rail,
                  stage,
                  warmth,
                  currency,
                  hasLink: Boolean(sanitizedLink.url),
                })
              }
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-4 text-xs font-semibold text-white transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#262626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 motion-reduce:hover:translate-y-0"
            >
              <span>Automate this cadence free (pre-filled)</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11.5px] text-[#52525B]">
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-[#14532D]"
              aria-hidden="true"
            />
            <span>
              Runs 100% in your browser — nothing is stored unless you click
              Automate.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

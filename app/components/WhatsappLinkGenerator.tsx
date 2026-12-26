"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { buildPrefilledNewInvoicePath } from "@/lib/email-generator";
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
import { ComposerStage } from "./ComposerStage";
import type { MascotMood } from "./HeroStickers";

const CURRENCIES: readonly GeneratorCurrency[] = ["USD", "EUR", "GBP", "INR"];

const STAGE_KEYCAP_META: Record<
  GeneratorStageId,
  { offset: string; shortLabel: string }
> = {
  early: { offset: "-3d", shortLabel: "Before due" },
  due: { offset: "0d", shortLabel: "Due today" },
  overdue_7: { offset: "+7d", shortLabel: "7d late" },
  partial: { offset: "Part", shortLabel: "Balance" },
  final_30: { offset: "+30d", shortLabel: "Final" },
};

function stageDotColor(tone: GeneratorTone): string {
  if (tone === "Firm") return "bg-[#FACC15]";
  if (tone === "Final notice") return "bg-[#FB7185]";
  return "bg-[#8CE668]";
}

function tonePillClasses(tone: GeneratorTone): string {
  if (tone === "Firm") return "border-[#FDE047] bg-[#FEF08A] text-[#713F12]";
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
  const [stage, setStage] = useState<GeneratorStageId>("due");
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [phone, setPhone] = useState("+1 415 555 0199");
  const [clientName, setClientName] = useState("Maya");
  const [currency, setCurrency] = useState<GeneratorCurrency>(defaultCurrency);
  const [amount, setAmount] = useState(
    CURRENCY_CONFIG[defaultCurrency].sampleAmount
  );
  const [projectName, setProjectName] = useState("Brand Sprint");
  const [dueDateLabel, setDueDateLabel] = useState("Dec 19");
  const [paymentLink, setPaymentLink] = useState(
    "https://buy.stripe.com/test-link"
  );
  const [senderName, setSenderName] = useState("");
  const [manualMessage, setManualMessage] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<"url" | "message" | null>(
    null
  );

  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!detailsOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setDetailsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDetailsOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [detailsOpen]);

  const activePreset =
    WHATSAPP_STAGE_PRESETS.find((item) => item.id === stage) ??
    WHATSAPP_STAGE_PRESETS[1];

  const mascotMood: MascotMood =
    copiedTarget !== null
      ? "copied"
      : activePreset.tone === "Final notice"
        ? "final"
        : activePreset.tone === "Firm"
          ? "firm"
          : "friendly";

  const normalizedPhone = useMemo(() => normalizeWhatsappNumber(phone), [phone]);
  const sanitizedLink = useMemo(
    () => sanitizePaymentLink(paymentLink),
    [paymentLink]
  );

  const generatedMessage = useMemo(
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

  const message = manualMessage ?? generatedMessage;
  const isEdited = manualMessage !== null;

  const waUrl = useMemo(
    () =>
      normalizedPhone.isValid
        ? buildWaMeUrl(normalizedPhone.digits, message)
        : null,
    [normalizedPhone, message]
  );

  const automateHref = useMemo(
    () =>
      buildPrefilledNewInvoicePath({
        projectName,
        clientName,
        currency,
        amount,
        dueDateIso: "",
        paymentLink,
      }),
    [projectName, clientName, currency, amount, paymentLink]
  );

  function clearManualEdit() {
    if (manualMessage !== null) setManualMessage(null);
  }

  function handleCurrencyChange(next: GeneratorCurrency) {
    const prevSample = CURRENCY_CONFIG[currency].sampleAmount;
    setCurrency(next);
    clearManualEdit();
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
      }, 2000);
    } catch {
      setCopiedTarget(null);
    }
  }

  return (
    <ComposerStage
      id={headingId}
      ariaLabel="WhatsApp payment reminder composer"
      mood={mascotMood}
    >
      {/* macOS Window Chrome: traffic dots + live tone badge + wa.me handle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-[22px] border-b border-black/[0.06] bg-[#FAFAFA] px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B6B]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFD166]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#4ADE80]" />
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums transition-colors",
              tonePillClasses(activePreset.tone)
            )}
          >
            <span className="font-mono">{STAGE_KEYCAP_META[stage].offset}</span>
            <span aria-hidden="true">·</span>
            <span>{activePreset.tone}</span>
          </span>
        </div>

        <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-white px-3 py-1 font-mono text-[11.5px] font-semibold tabular-nums text-[#52525B]">
          {normalizedPhone.isValid
            ? `wa.me/${normalizedPhone.digits}`
            : "Add country code"}
        </span>
      </div>

      {/* Signature Mint-Lime 3D Keycap Escalation Dock */}
      <div className="mx-3.5 mt-3.5 rounded-2xl border border-black/[0.06] bg-[#D6F7A3] p-2 sm:mx-4 sm:mt-4">
        <div
          role="tablist"
          aria-label="Reminder timing"
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-5"
        >
          {WHATSAPP_STAGE_PRESETS.map((preset) => {
            const active = stage === preset.id;
            const meta = STAGE_KEYCAP_META[preset.id];
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStage(preset.id);
                  clearManualEdit();
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] active:translate-y-[2px] active:shadow-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0",
                  active
                    ? "-translate-y-0.5 border-[#111111] bg-[#111111] text-white shadow-[0_3px_0_rgba(17,17,17,0.28)]"
                    : "border-black/10 bg-white text-[#111111] shadow-[0_3px_0_rgba(17,17,17,0.1)] hover:-translate-y-0.5"
                )}
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-bold leading-none tabular-nums">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-2 w-2 rounded-full",
                      stageDotColor(preset.tone)
                    )}
                  />
                  <span>{meta.offset}</span>
                </span>
                <span
                  className={cn(
                    "mt-1 text-[11px] font-medium leading-none",
                    active ? "text-white/85" : "text-[#52525B]"
                  )}
                >
                  {meta.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Calm Pure-White Hairline Metadata Rows */}
      <div className="mt-3 divide-y divide-black/[0.06] border-y border-black/[0.07] text-[14px]">
        {/* Row 1: Phone, Client, Amount */}
        <div className="grid grid-cols-1 divide-y divide-black/[0.06] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
          <label className="flex h-11 items-center gap-2.5 px-4 sm:col-span-5 sm:px-5">
            <span className="w-12 shrink-0 text-[13px] text-[#63636A]">
              Phone
            </span>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 415 555 0199"
              className={cn(
                "w-full min-w-0 bg-transparent font-mono text-[13.5px] font-semibold tabular-nums placeholder:text-[#A1A1AA] focus:outline-none",
                normalizedPhone.isValid ? "text-[#111111]" : "text-[#E11D48]"
              )}
            />
          </label>

          <label className="flex h-11 items-center gap-2.5 px-4 sm:col-span-3">
            <span className="shrink-0 text-[13px] text-[#63636A]">Client</span>
            <input
              type="text"
              value={clientName}
              onChange={(e) => {
                setClientName(e.target.value);
                clearManualEdit();
              }}
              placeholder="Maya"
              className="w-full min-w-0 bg-transparent text-[14px] font-medium text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
            />
          </label>

          <div className="flex h-11 items-center gap-2 px-4 sm:col-span-4 sm:pr-5">
            <span className="shrink-0 text-[13px] text-[#63636A]">Amount</span>
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) =>
                handleCurrencyChange(e.target.value as GeneratorCurrency)
              }
              className="cursor-pointer bg-transparent font-mono text-[13px] font-semibold text-[#52525B] focus:text-[#111111] focus:outline-none"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            <input
              type="text"
              inputMode="decimal"
              aria-label="Amount due"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                clearManualEdit();
              }}
              placeholder={CURRENCY_CONFIG[currency].sampleAmount}
              className="w-full min-w-0 bg-transparent font-mono text-[14px] font-semibold tabular-nums text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
            />
          </div>
        </div>

        {/* Row 2: Payment link + Zero-CLS anchored Details popover */}
        <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:flex-nowrap sm:px-5">
          <label className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="w-12 shrink-0 text-[13px] text-[#63636A]">
              Link
            </span>
            <input
              type="url"
              value={paymentLink}
              onChange={(e) => {
                setPaymentLink(e.target.value);
                clearManualEdit();
              }}
              placeholder="https://buy.stripe.com/..."
              className={cn(
                "w-full min-w-0 bg-transparent font-mono text-[13px] placeholder:text-[#A1A1AA] focus:outline-none",
                sanitizedLink.error ? "text-[#E11D48]" : "text-[#111111]"
              )}
            />
          </label>

          <div ref={popoverRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={detailsOpen}
              aria-haspopup="dialog"
              onClick={() => setDetailsOpen((prev) => !prev)}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                detailsOpen
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-black/[0.08] bg-[#F4F4F5] text-[#52525B] hover:border-black/15 hover:text-[#111111]"
              )}
            >
              <span>Details</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-150",
                  detailsOpen ? "rotate-180" : ""
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>

            {detailsOpen && (
              <div
                role="dialog"
                aria-label="Optional WhatsApp reminder details"
                className="absolute right-0 top-[calc(100%+8px)] z-30 w-[280px] divide-y divide-black/[0.06] rounded-2xl border border-black/[0.1] bg-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)]"
              >
                <label className="flex h-10 items-center gap-2.5 px-3.5">
                  <span className="w-14 shrink-0 text-[12px] text-[#63636A]">
                    Project
                  </span>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => {
                      setProjectName(e.target.value);
                      clearManualEdit();
                    }}
                    placeholder="Brand Sprint"
                    className="w-full min-w-0 bg-transparent text-[13px] text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
                  />
                </label>

                <label className="flex h-10 items-center gap-2.5 px-3.5">
                  <span className="w-14 shrink-0 text-[12px] text-[#63636A]">
                    Due
                  </span>
                  <input
                    type="text"
                    value={dueDateLabel}
                    onChange={(e) => {
                      setDueDateLabel(e.target.value);
                      clearManualEdit();
                    }}
                    placeholder="Dec 19"
                    className="w-full min-w-0 bg-transparent text-[13px] text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
                  />
                </label>

                <label className="flex h-10 items-center gap-2.5 px-3.5">
                  <span className="w-14 shrink-0 text-[12px] text-[#63636A]">
                    From
                  </span>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      clearManualEdit();
                    }}
                    placeholder="Alex"
                    className="w-full min-w-0 bg-transparent text-[13px] text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Directly editable WhatsApp chat bubble canvas */}
      <div className="bg-[#F6F7F2] px-4 py-5 sm:px-5 sm:py-6">
        <div className="relative rounded-2xl rounded-tl-sm border border-[#BBF7D0] bg-[#DCFCE7] px-4 py-3.5 shadow-[0_3px_0_rgba(20,83,45,0.08)]">
          <textarea
            aria-label="WhatsApp message text"
            value={message}
            onChange={(e) => setManualMessage(e.target.value)}
            rows={4}
            className="block w-full resize-none bg-transparent font-sans text-[15px] leading-[1.6] text-[#111111] focus:outline-none"
          />
          {isEdited && (
            <button
              type="button"
              onClick={() => setManualMessage(null)}
              className="mt-1 inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-white/70 px-2.5 text-[11.5px] font-semibold text-[#14532D] transition-colors hover:bg-white"
            >
              <RotateCcw
                className="h-3 w-3"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline wa.me URL bar with tactile Copy pill */}
      <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] bg-white px-4 py-2.5 sm:px-5">
        <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-[#52525B]">
          {waUrl ?? normalizedPhone.hint ?? "Enter a valid number with country code"}
        </code>
        <button
          type="button"
          disabled={!waUrl}
          onClick={() => handleCopy("url")}
          className={cn(
            "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
            !waUrl
              ? "cursor-not-allowed border-black/[0.06] bg-[#F4F4F5] text-[#A1A1AA]"
              : copiedTarget === "url"
                ? "cursor-pointer border-[#111111]/20 bg-[#C3F584] text-[#111111]"
                : "cursor-pointer border-black/10 bg-[#FAFAFA] text-[#111111] shadow-[0_2px_0_rgba(17,17,17,0.06)] hover:bg-[#F4F4F5] active:translate-y-[1px] active:shadow-none"
          )}
        >
          {copiedTarget === "url" ? (
            <>
              <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy
                className="h-3 w-3 text-[#52525B]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Copy link</span>
            </>
          )}
        </button>
      </div>

      {/* Tactile Pill Bottom Action Bar (DESIGN.md token parity) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-[22px] border-t border-black/[0.06] bg-[#FAFAFA] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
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
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] px-5 text-[13.5px] font-semibold text-white shadow-[0_3px_0_rgba(17,17,17,0.24)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#262626] active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span>Open in WhatsApp</span>
              <ExternalLink
                className="h-3.5 w-3.5"
                strokeWidth={2}
                aria-hidden="true"
              />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex h-10 cursor-not-allowed items-center rounded-full bg-[#E4E4E7] px-5 text-[13.5px] font-semibold text-[#71717A]"
            >
              Open in WhatsApp
            </button>
          )}

          <button
            type="button"
            onClick={() => handleCopy("message")}
            className={cn(
              "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[13.5px] font-semibold transition-all duration-150 active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
              copiedTarget === "message"
                ? "border-[#111111]/20 bg-[#C3F584] text-[#111111] shadow-[0_2px_0_rgba(17,17,17,0.12)]"
                : "border-black/10 bg-white text-[#111111] shadow-[0_2px_0_rgba(17,17,17,0.08)] hover:-translate-y-0.5 hover:bg-[#F4F4F5]"
            )}
          >
            {copiedTarget === "message" ? (
              <>
                <Check
                  className="h-3.5 w-3.5"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy
                  className="h-3.5 w-3.5 text-[#52525B]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Copy text</span>
              </>
            )}
          </button>
        </div>

        <Link
          href={automateHref}
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/12 bg-[#C3F584] px-4 text-[13.5px] font-semibold text-[#111111] shadow-[0_3px_0_rgba(17,17,17,0.14)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#B8EE72] active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <span>Automate follow-ups</span>
          <ArrowRight
            className="h-3.5 w-3.5"
            strokeWidth={2.2}
            aria-hidden="true"
          />
        </Link>
      </div>
    </ComposerStage>
  );
}

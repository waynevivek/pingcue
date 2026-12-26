"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Mail,
  RotateCcw,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  addDaysIsoDate,
  buildEmailReminderDraft,
  buildGmailComposeUrl,
  buildMailtoUrl,
  buildPrefilledNewInvoicePath,
  CURRENCY_CONFIG,
  formatReadableDate,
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
import { ComposerStage } from "./ComposerStage";
import type { MascotMood } from "./HeroStickers";

const CURRENCIES: readonly GeneratorCurrency[] = ["USD", "EUR", "GBP", "INR"];
const FALLBACK_DUE_DATE_ISO = "2026-12-19";

const STAGE_NODES: ReadonlyArray<{
  id: EmailStageId;
  offsetDays: number;
  offsetLabel: string;
  label: string;
  tone: GeneratorTone;
  summary: string;
}> = [
  {
    id: "early",
    offsetDays: -3,
    offsetLabel: "-3d",
    label: "Before due",
    tone: "Friendly",
    summary: "Early heads-up before the due date",
  },
  {
    id: "due",
    offsetDays: 0,
    offsetLabel: "0d",
    label: "Due today",
    tone: "Friendly",
    summary: "Same-day bump with payment link",
  },
  {
    id: "overdue_3",
    offsetDays: 3,
    offsetLabel: "+3d",
    label: "3d late",
    tone: "Friendly",
    summary: "Polite check-in for buried inbox",
  },
  {
    id: "overdue_7",
    offsetDays: 7,
    offsetLabel: "+7d",
    label: "7d late",
    tone: "Firm",
    summary: "Firm ask for payment or date",
  },
  {
    id: "final_30",
    offsetDays: 30,
    offsetLabel: "+30d",
    label: "Final",
    tone: "Final notice",
    summary: "Final notice before pausing work",
  },
];

function subscribeNoop(): () => void {
  return () => {};
}

function getClientTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getServerTodayIso(): string | null {
  return null;
}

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

export function EmailReminderGenerator({
  defaultRail = "general",
  defaultCurrency,
  headingId = "email-reminder-generator",
}: {
  defaultRail?: PaymentRailId;
  defaultCurrency?: GeneratorCurrency;
  headingId?: string;
}) {
  const initialRail =
    PAYMENT_RAIL_PRESETS.find((item) => item.id === defaultRail) ??
    PAYMENT_RAIL_PRESETS[0];
  const resolvedCurrency = defaultCurrency ?? initialRail.defaultCurrency;

  const [rail, setRail] = useState<PaymentRailId>(defaultRail);
  const [stage, setStage] = useState<EmailStageId>("overdue_7");
  const [warmth, setWarmth] = useState<RelationshipWarmth>("warm");
  const [viewMode, setViewMode] = useState<"email" | "schedule">("email");
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [clientName, setClientName] = useState("Maya");
  const [clientEmail, setClientEmail] = useState("");
  const [projectName, setProjectName] = useState("Brand Sprint");
  const [currency, setCurrency] = useState<GeneratorCurrency>(resolvedCurrency);
  const [amount, setAmount] = useState(
    CURRENCY_CONFIG[resolvedCurrency].sampleAmount
  );
  const [dueDateOverride, setDueDateOverride] = useState<string | null>(null);
  const [paymentLink, setPaymentLink] = useState(initialRail.sampleLink);
  const [senderName, setSenderName] = useState("Alex");

  const [manualDraft, setManualDraft] = useState<{
    subject?: string;
    body?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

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

  const todayIso = useSyncExternalStore(
    subscribeNoop,
    getClientTodayIso,
    getServerTodayIso
  );
  const dueDateIso =
    dueDateOverride ??
    (todayIso
      ? (addDaysIsoDate(todayIso, -7) ?? FALLBACK_DUE_DATE_ISO)
      : FALLBACK_DUE_DATE_ISO);

  const activeRail =
    PAYMENT_RAIL_PRESETS.find((item) => item.id === rail) ??
    PAYMENT_RAIL_PRESETS[0];

  const activeNode = STAGE_NODES.find((node) => node.id === stage);

  const sanitizedLink = useMemo(
    () => sanitizePaymentLink(paymentLink),
    [paymentLink]
  );

  const generated = useMemo(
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

  const subject = manualDraft?.subject ?? generated.subject;
  const body = manualDraft?.body ?? generated.body;
  const isEdited = manualDraft !== null;

  const activeTone: GeneratorTone =
    stage === "partial" ? "Firm" : (activeNode?.tone ?? "Friendly");

  const mascotMood: MascotMood = copied
    ? "copied"
    : activeTone === "Final notice"
      ? "final"
      : activeTone === "Firm"
        ? "firm"
        : "friendly";

  const scheduleSteps = useMemo(
    () =>
      STAGE_NODES.map((node) => {
        const targetIso = addDaysIsoDate(dueDateIso, node.offsetDays);
        return {
          ...node,
          dateLabel: targetIso ? formatReadableDate(targetIso) : node.offsetLabel,
        };
      }),
    [dueDateIso]
  );

  const gmailUrl = useMemo(
    () => buildGmailComposeUrl({ to: clientEmail, subject, body }),
    [clientEmail, subject, body]
  );

  const mailtoUrl = useMemo(
    () => buildMailtoUrl({ to: clientEmail, subject, body }),
    [clientEmail, subject, body]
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

  function clearManualEdits() {
    if (manualDraft) setManualDraft(null);
  }

  function handleRailChange(nextRail: PaymentRailId) {
    const prevPreset = activeRail;
    const nextPreset =
      PAYMENT_RAIL_PRESETS.find((item) => item.id === nextRail) ??
      PAYMENT_RAIL_PRESETS[0];

    setRail(nextRail);
    clearManualEdits();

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
    clearManualEdits();
    if (amount === prevSample) {
      setAmount(CURRENCY_CONFIG[next].sampleAmount);
    }
  }

  function handleDueDateChange(nextIso: string) {
    setDueDateOverride(nextIso);
    clearManualEdits();
    if (todayIso && stage !== "partial") {
      const suggested = suggestStageForDueDate(nextIso, todayIso);
      if (suggested) {
        setStage(
          suggested.stage === "overdue_14" ? "overdue_7" : suggested.stage
        );
      }
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setCopied(true);
      trackEvent("email_generator_copy", {
        target: "full",
        rail,
        stage,
        warmth,
        currency,
        hasLink: Boolean(sanitizedLink.url),
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <ComposerStage
      id={headingId}
      ariaLabel="Invoice reminder email composer"
      mood={mascotMood}
    >
      {/* macOS Window Chrome: traffic dots + live tone badge + mode switch + rail */}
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
              tonePillClasses(activeTone)
            )}
          >
            <span className="font-mono">
              {stage === "partial"
                ? "Partial"
                : (activeNode?.offsetLabel ?? "+7d")}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeTone}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* In-place Email / Schedule pill switch */}
          <div
            role="tablist"
            aria-label="Composer mode"
            className="inline-flex rounded-full border border-black/[0.08] bg-[#F4F4F5] p-0.5 text-[12px] font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "email"}
              onClick={() => setViewMode("email")}
              className={cn(
                "h-7 cursor-pointer rounded-full px-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                viewMode === "email"
                  ? "bg-white text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                  : "text-[#52525B] hover:text-[#111111]"
              )}
            >
              Email
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "schedule"}
              onClick={() => setViewMode("schedule")}
              className={cn(
                "h-7 cursor-pointer rounded-full px-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]",
                viewMode === "schedule"
                  ? "bg-white text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                  : "text-[#52525B] hover:text-[#111111]"
              )}
            >
              Schedule
            </button>
          </div>

          <div className="relative">
            <select
              aria-label="Payment method"
              value={rail}
              onChange={(e) => handleRailChange(e.target.value as PaymentRailId)}
              className="h-8 cursor-pointer appearance-none rounded-full border border-black/[0.08] bg-white pl-3 pr-7 text-[12.5px] font-semibold text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-black/20 focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
            >
              {PAYMENT_RAIL_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.shortLabel}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Signature Mint-Lime 3D Keycap Escalation Dock */}
      <div className="mx-3.5 mt-3.5 rounded-2xl border border-black/[0.06] bg-[#D6F7A3] p-2 sm:mx-4 sm:mt-4">
        <div
          role="tablist"
          aria-label="Reminder timing"
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-5"
        >
          {STAGE_NODES.map((node) => {
            const active = stage === node.id;
            return (
              <button
                key={node.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStage(node.id);
                  setViewMode("email");
                  clearManualEdits();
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
                      stageDotColor(node.tone)
                    )}
                  />
                  <span>{node.offsetLabel}</span>
                </span>
                <span
                  className={cn(
                    "mt-1 text-[11px] font-medium leading-none",
                    active ? "text-white/85" : "text-[#52525B]"
                  )}
                >
                  {node.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Calm Pure-White Hairline Metadata Rows */}
      <div className="mt-3 divide-y divide-black/[0.06] border-y border-black/[0.07] text-[14px]">
        {/* Row 1: Client, Amount, Due */}
        <div className="grid grid-cols-1 divide-y divide-black/[0.06] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
          <label className="flex h-11 items-center gap-2.5 px-4 sm:col-span-4 sm:px-5">
            <span className="w-12 shrink-0 text-[13px] text-[#63636A]">
              Client
            </span>
            <input
              type="text"
              value={clientName}
              onChange={(e) => {
                setClientName(e.target.value);
                clearManualEdits();
              }}
              placeholder="Maya"
              className="w-full min-w-0 bg-transparent text-[14px] font-medium text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
            />
          </label>

          <div className="flex h-11 items-center gap-2 px-4 sm:col-span-4">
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
                clearManualEdits();
              }}
              placeholder={CURRENCY_CONFIG[currency].sampleAmount}
              className="w-full min-w-0 bg-transparent font-mono text-[14px] font-semibold tabular-nums text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
            />
          </div>

          <label className="flex h-11 items-center gap-2.5 px-4 sm:col-span-4 sm:pr-5">
            <span className="shrink-0 text-[13px] text-[#63636A]">Due</span>
            <input
              type="date"
              value={dueDateIso}
              onChange={(e) => handleDueDateChange(e.target.value)}
              className="w-full min-w-0 bg-transparent font-mono text-[13px] font-semibold tabular-nums text-[#111111] focus:outline-none"
            />
          </label>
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
                clearManualEdits();
              }}
              placeholder={activeRail.placeholderLink}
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
                aria-label="Optional invoice details"
                className="absolute right-0 top-[calc(100%+8px)] z-30 w-[296px] divide-y divide-black/[0.06] rounded-2xl border border-black/[0.1] bg-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)]"
              >
                <label className="flex h-10 items-center gap-2.5 px-3.5">
                  <span className="w-14 shrink-0 text-[12px] text-[#63636A]">
                    To
                  </span>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="maya@company.com"
                    className="w-full min-w-0 bg-transparent text-[13px] text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
                  />
                </label>

                <label className="flex h-10 items-center gap-2.5 px-3.5">
                  <span className="w-14 shrink-0 text-[12px] text-[#63636A]">
                    Project
                  </span>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => {
                      setProjectName(e.target.value);
                      clearManualEdits();
                    }}
                    placeholder="Brand Sprint"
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
                      clearManualEdits();
                    }}
                    placeholder="Alex"
                    className="w-full min-w-0 bg-transparent text-[13px] text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
                  />
                </label>

                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="text-[12px] text-[#63636A]">Mode</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setStage((prev) =>
                          prev === "partial" ? "overdue_7" : "partial"
                        );
                        clearManualEdits();
                      }}
                      className={cn(
                        "h-7 cursor-pointer rounded-full px-3 text-[12px] font-semibold transition-colors",
                        stage === "partial"
                          ? "bg-[#111111] text-white"
                          : "bg-[#F4F4F5] text-[#52525B] hover:text-[#111111]"
                      )}
                    >
                      Partial
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWarmth((prev) =>
                          prev === "warm" ? "direct" : "warm"
                        );
                        clearManualEdits();
                      }}
                      className="h-7 cursor-pointer rounded-full bg-[#F4F4F5] px-3 text-[12px] font-semibold text-[#52525B] transition-colors hover:text-[#111111]"
                    >
                      {warmth === "warm" ? "Warm" : "Direct"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 3: Directly editable Subject */}
        <div className="flex h-12 items-center gap-2.5 px-4 sm:px-5">
          <span className="w-12 shrink-0 text-[13px] text-[#63636A]">
            Subject
          </span>
          <input
            type="text"
            aria-label="Email subject"
            value={subject}
            onChange={(e) =>
              setManualDraft((prev) => ({ ...prev, subject: e.target.value }))
            }
            className="w-full min-w-0 bg-transparent text-[14.5px] font-semibold tracking-[-0.01em] text-[#111111] focus:outline-none"
          />
          {isEdited && (
            <button
              type="button"
              onClick={() => setManualDraft(null)}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#F4F4F5] px-2.5 text-[12px] font-semibold text-[#52525B] transition-colors hover:bg-[#EAEAEF] hover:text-[#111111]"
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

      {/* Main Writing Canvas: Spatial Continuity (fixed min-height across Email & Schedule) */}
      <div className="min-h-[312px] bg-white px-4 py-4 sm:px-5 sm:py-5">
        {viewMode === "email" ? (
          <textarea
            aria-label="Email message body"
            value={body}
            onChange={(e) =>
              setManualDraft((prev) => ({ ...prev, body: e.target.value }))
            }
            rows={11}
            className="block w-full resize-y bg-transparent font-sans text-[15px] leading-[1.68] text-[#111111] focus:outline-none"
          />
        ) : (
          <div className="flex min-h-[272px] flex-col justify-between gap-4">
            <ol className="space-y-1.5">
              {scheduleSteps.map((step) => {
                const isActive = stage === step.id;
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setStage(step.id);
                        setViewMode("email");
                        clearManualEdits();
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-150",
                        isActive
                          ? "border-[#111111] bg-[#FFFBEB] shadow-[0_2px_0_rgba(17,17,17,0.1)]"
                          : "border-black/[0.06] bg-white hover:border-black/15 hover:bg-[#FAFAFA]"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "inline-flex w-12 shrink-0 items-center justify-center rounded-full border py-0.5 font-mono text-[11.5px] font-semibold tabular-nums",
                            isActive
                              ? "border-[#111111] bg-[#111111] text-white"
                              : tonePillClasses(step.tone)
                          )}
                        >
                          {step.offsetLabel}
                        </span>
                        <span className="truncate text-[14px] font-medium text-[#111111]">
                          {step.summary}
                        </span>
                      </div>

                      <span className="shrink-0 font-mono text-[12.5px] font-medium tabular-nums text-[#52525B]">
                        {step.dateLabel}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3 text-[13px] text-[#52525B]">
              <span className="tabular-nums">
                {clientName.trim() || "Client"} · {generated.amountFormatted} ·
                stops automatically when paid
              </span>
              <Link
                href={automateHref}
                onClick={() =>
                  trackEvent("email_generator_automate", {
                    rail,
                    stage,
                    warmth,
                    currency,
                    fromView: "schedule",
                    hasLink: Boolean(sanitizedLink.url),
                  })
                }
                className="font-semibold text-[#111111] underline underline-offset-4 hover:text-[#52525B]"
              >
                Run this schedule free
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Tactile Pill Bottom Action Bar (DESIGN.md token parity) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-[22px] border-t border-black/[0.06] bg-[#FAFAFA] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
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
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] px-5 text-[13.5px] font-semibold text-white shadow-[0_3px_0_rgba(17,17,17,0.24)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#262626] active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <span>Open in Gmail</span>
            <ExternalLink
              className="h-3.5 w-3.5"
              strokeWidth={2}
              aria-hidden="true"
            />
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[13.5px] font-semibold transition-all duration-150 active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
              copied
                ? "border-[#111111]/20 bg-[#C3F584] text-[#111111] shadow-[0_2px_0_rgba(17,17,17,0.12)]"
                : "border-black/10 bg-white text-[#111111] shadow-[0_2px_0_rgba(17,17,17,0.08)] hover:-translate-y-0.5 hover:bg-[#F4F4F5]"
            )}
          >
            {copied ? (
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
                <span>Copy</span>
              </>
            )}
          </button>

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
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold text-[#52525B] transition-colors hover:bg-black/[0.05] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            <Mail
              className="h-3.5 w-3.5"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Mail</span>
          </a>
        </div>

        <Link
          href={automateHref}
          onClick={() =>
            trackEvent("email_generator_automate", {
              rail,
              stage,
              warmth,
              currency,
              fromView: viewMode,
              hasLink: Boolean(sanitizedLink.url),
            })
          }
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

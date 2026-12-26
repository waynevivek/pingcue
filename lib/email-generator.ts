import {
  CURRENCY_CONFIG,
  formatGeneratorAmount,
  sanitizePaymentLink,
  type GeneratorCurrency,
  type GeneratorTone,
} from "./whatsapp-generator.ts";

export type PaymentRailId = "general" | "stripe" | "wise_paypal" | "upi";

export type RelationshipWarmth = "warm" | "direct";

export type EmailStageId =
  | "early"
  | "due"
  | "overdue_3"
  | "overdue_7"
  | "overdue_14"
  | "final_30"
  | "partial";

export type EmailStagePreset = {
  id: EmailStageId;
  offsetDays: number;
  offsetLabel: string;
  label: string;
  tone: GeneratorTone;
  description: string;
};

export type PaymentRailPreset = {
  id: PaymentRailId;
  label: string;
  shortLabel: string;
  defaultCurrency: GeneratorCurrency;
  sampleLink: string;
  placeholderLink: string;
  ctaLabel: string;
};

export const PAYMENT_RAIL_PRESETS: readonly PaymentRailPreset[] = [
  {
    id: "general",
    label: "Any payment link",
    shortLabel: "Any link",
    defaultCurrency: "USD",
    sampleLink: "https://buy.stripe.com/test-link",
    placeholderLink: "https://buy.stripe.com/... or bank/payment URL",
    ctaLabel: "payment link",
  },
  {
    id: "stripe",
    label: "Stripe Payment Link",
    shortLabel: "Stripe Link",
    defaultCurrency: "USD",
    sampleLink: "https://buy.stripe.com/test-link",
    placeholderLink: "https://buy.stripe.com/...",
    ctaLabel: "Stripe payment link",
  },
  {
    id: "wise_paypal",
    label: "Wise / PayPal",
    shortLabel: "Wise / PayPal",
    defaultCurrency: "USD",
    sampleLink: "https://wise.com/pay/r/example",
    placeholderLink: "https://wise.com/pay/... or https://paypal.me/...",
    ctaLabel: "Wise / PayPal link",
  },
  {
    id: "upi",
    label: "UPI / Razorpay (INR)",
    shortLabel: "UPI / Razorpay",
    defaultCurrency: "INR",
    sampleLink: "https://rzp.io/l/example-invoice",
    placeholderLink: "https://rzp.io/l/... (Razorpay / hosted UPI link)",
    ctaLabel: "Razorpay / UPI link",
  },
] as const;

export const EMAIL_STAGE_PRESETS: readonly EmailStagePreset[] = [
  {
    id: "early",
    offsetDays: -3,
    offsetLabel: "-3d",
    label: "Pre-due",
    tone: "Friendly",
    description: "Warm heads-up 3 days before due date so it enters their pay run.",
  },
  {
    id: "due",
    offsetDays: 0,
    offsetLabel: "0d",
    label: "Due today",
    tone: "Friendly",
    description: "Short same-day nudge bringing the payment link back to the top.",
  },
  {
    id: "overdue_3",
    offsetDays: 3,
    offsetLabel: "+3d",
    label: "3d overdue",
    tone: "Friendly",
    description: "Polite check-in assuming the invoice slipped past a busy inbox.",
  },
  {
    id: "overdue_7",
    offsetDays: 7,
    offsetLabel: "+7d",
    label: "7d overdue",
    tone: "Firm",
    description: "Clear follow-up asking for payment or a confirmed settlement date.",
  },
  {
    id: "overdue_14",
    offsetDays: 14,
    offsetLabel: "+14d",
    label: "14d overdue",
    tone: "Firm",
    description: "Direct overdue notice requesting same-day confirmation.",
  },
  {
    id: "final_30",
    offsetDays: 30,
    offsetLabel: "+30d",
    label: "Final notice",
    tone: "Final notice",
    description: "Calm, documented final reminder before pausing ongoing work.",
  },
  {
    id: "partial",
    offsetDays: 3,
    offsetLabel: "Partial",
    label: "Remaining balance",
    tone: "Friendly",
    description: "Thanks the client for what arrived and chases only the unpaid remainder.",
  },
] as const;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_CURRENCIES = new Set<GeneratorCurrency>(["USD", "EUR", "GBP", "INR"]);

function parseIsoUtc(iso: string): Date | null {
  if (!ISO_DATE_RE.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return null;
  }
  return date;
}

export function addDaysIsoDate(iso: string, days: number): string | null {
  const base = parseIsoUtc(iso);
  if (!base) return null;
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function formatReadableDate(iso: string): string {
  const parsed = parseIsoUtc(iso);
  if (!parsed) return iso.trim() || "the due date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

/**
 * Computes (today - dueDate) in whole days.
 * Positive = overdue; 0 = due today; negative = days until due.
 */
export function computeDaysRelativeToDue(
  dueDateIso: string,
  todayIso: string
): number | null {
  const due = parseIsoUtc(dueDateIso);
  const today = parseIsoUtc(todayIso);
  if (!due || !today) return null;
  return Math.round((today.getTime() - due.getTime()) / 86_400_000);
}

export function suggestStageForDueDate(
  dueDateIso: string,
  todayIso: string
): { stage: EmailStageId; daysDelta: number } | null {
  const daysDelta = computeDaysRelativeToDue(dueDateIso, todayIso);
  if (daysDelta === null) return null;

  if (daysDelta < 0) return { stage: "early", daysDelta };
  if (daysDelta === 0) return { stage: "due", daysDelta };
  if (daysDelta <= 5) return { stage: "overdue_3", daysDelta };
  if (daysDelta <= 11) return { stage: "overdue_7", daysDelta };
  if (daysDelta <= 23) return { stage: "overdue_14", daysDelta };
  return { stage: "final_30", daysDelta };
}

export type EmailReminderInput = {
  clientName: string;
  clientEmail?: string;
  projectName: string;
  amount: string;
  currency: GeneratorCurrency;
  dueDateIso: string;
  paymentLink: string;
  senderName?: string;
  stage: EmailStageId;
  rail: PaymentRailId;
  warmth: RelationshipWarmth;
};

export type EmailReminderDraft = {
  subject: string;
  body: string;
  tone: GeneratorTone;
  offsetDays: number;
  railLabel: string;
  amountFormatted: string;
};

function getRailHelperLine(
  rail: PaymentRailId,
  stage: EmailStageId,
  currency: GeneratorCurrency
): string | null {
  if (rail === "stripe") {
    if (stage === "early" || stage === "due") {
      return "Stripe emails a receipt automatically as soon as checkout completes—reply here if your team needs a W-9 or billing details added.";
    }
    if (stage === "overdue_3" || stage === "overdue_7") {
      return "If a corporate card limit is holding this up or your team prefers ACH/bank transfer, just reply and I will send bank details right over.";
    }
    return null;
  }

  if (rail === "wise_paypal") {
    if (stage === "early") {
      return `Since cross-border transfers can take 1–2 business days to clear, sharing this early in case it helps with your weekly payment run (please keep currency set to ${currency}).`;
    }
    if (stage === "overdue_3" || stage === "overdue_7") {
      return "If your finance team already initiated a Wise, PayPal, or bank transfer, please reply with the confirmation or reference number so I can watch for it.";
    }
    return null;
  }

  if (rail === "upi") {
    if (stage === "early" || stage === "due") {
      return "Please share the UTR or payment screenshot once completed so I can mark it settled right away.";
    }
    if (stage === "overdue_3" || stage === "overdue_7") {
      return "Happy to share NEFT/IMPS details if the amount exceeds your daily UPI limit, and please let me know if TDS applies so I can match the final credit.";
    }
    return null;
  }

  return null;
}

export function buildEmailReminderDraft(
  input: EmailReminderInput
): EmailReminderDraft {
  const client = input.clientName.trim() || "there";
  const project = input.projectName.trim() || "our invoice";
  const amountFormatted = formatGeneratorAmount(input.amount, input.currency);
  const dueReadable = formatReadableDate(input.dueDateIso);
  const safeLink = sanitizePaymentLink(input.paymentLink).url;
  const sender = input.senderName?.trim() || "[Your Name]";

  const preset =
    EMAIL_STAGE_PRESETS.find((item) => item.id === input.stage) ??
    EMAIL_STAGE_PRESETS[2];
  const railPreset =
    PAYMENT_RAIL_PRESETS.find((item) => item.id === input.rail) ??
    PAYMENT_RAIL_PRESETS[0];

  const isWarm = input.warmth === "warm";
  const railHint = getRailHelperLine(input.rail, input.stage, input.currency);

  let subject: string;
  let opening: string;
  let closing: string;

  switch (input.stage) {
    case "early":
      subject = `Friendly heads-up: ${project} (${amountFormatted}) due ${dueReadable}`;
      opening = isWarm
        ? `Hope your week is going well! Quick heads-up that the ${amountFormatted} invoice for "${project}" is coming due on ${dueReadable}.`
        : `Quick heads-up that the ${amountFormatted} invoice for "${project}" is due on ${dueReadable}.`;
      closing =
        "Feel free to reply here if you need any extra details for your records.";
      break;

    case "due":
      subject = `Due today: ${project} (${amountFormatted})`;
      opening = isWarm
        ? `Hope you're having a smooth week. Just floating this to the top of your inbox—the ${amountFormatted} balance for "${project}" is due today (${dueReadable}).`
        : `Reminder that the ${amountFormatted} balance for "${project}" is due today (${dueReadable}).`;
      closing =
        "If payment is already on its way, please ignore this note—or reply with the receipt and I'll mark it settled right away.";
      break;

    case "overdue_3":
      subject = `Checking in: ${project} (${amountFormatted}, 3 days past due)`;
      opening = isWarm
        ? `Checking in on the ${amountFormatted} invoice for "${project}", which passed its ${dueReadable} due date 3 days ago. Totally understand things get buried during busy weeks.`
        : `Checking in on the ${amountFormatted} invoice for "${project}", which is now 3 days past the ${dueReadable} due date.`;
      closing =
        "Let me know if anything is missing on my side or if payment is already in transit.";
      break;

    case "overdue_7":
      subject = `Follow-up: ${project} — ${amountFormatted} (7 days overdue)`;
      opening = isWarm
        ? `Following up on the ${amountFormatted} invoice for "${project}", now 7 days past the ${dueReadable} due date.`
        : `Following up on the overdue ${amountFormatted} balance for "${project}" (due ${dueReadable}, now 7 days past due).`;
      closing = isWarm
        ? "Could you settle this when you have a moment, or reply with the date it is scheduled in your payment run?"
        : "Please complete payment today using the link above, or reply directly with the confirmed settlement date.";
      break;

    case "overdue_14":
      subject = `Overdue invoice: ${project} — ${amountFormatted} (14 days past due)`;
      opening = `This is a direct follow-up that the ${amountFormatted} balance for "${project}" (due ${dueReadable}) is now 14 days overdue.`;
      closing =
        "Please clear the balance today or reply today with the exact transfer date so I can update my records.";
      break;

    case "final_30":
      subject = `Final notice: ${project} — ${amountFormatted} (30 days overdue)`;
      opening = `The ${amountFormatted} invoice for "${project}" (originally due ${dueReadable}) is now 30 days overdue.`;
      closing = isWarm
        ? "This is my final automated reminder before we need to pause upcoming work. Please settle today or reply immediately so we can resolve this cleanly."
        : "This is my final reminder before pausing ongoing deliverables and escalating this account. Please clear the balance today or reply today with transfer confirmation.";
      break;

    case "partial":
      subject = `Remaining balance: ${amountFormatted} for ${project}`;
      opening = isWarm
        ? `Thanks again for the earlier payment received on "${project}". Following up on the remaining balance of ${amountFormatted} (due ${dueReadable}).`
        : `Following up on the remaining unpaid balance of ${amountFormatted} for "${project}" (originally due ${dueReadable}).`;
      closing =
        "Let me know if you need an updated receipt or confirmation once the remainder clears.";
      break;
  }

  const paragraphs: string[] = [`Hi ${client},`, "", opening];

  if (safeLink) {
    paragraphs.push(
      "",
      `You can settle directly via this ${railPreset.ctaLabel}:`,
      safeLink
    );
  }

  if (railHint) {
    paragraphs.push("", railHint);
  }

  paragraphs.push("", closing, "", isWarm ? "Best," : "Regards,", sender);

  return {
    subject,
    body: paragraphs.join("\n"),
    tone: preset.tone,
    offsetDays: preset.offsetDays,
    railLabel: railPreset.label,
    amountFormatted,
  };
}

export type CadencePreviewStep = {
  offsetDays: number;
  offsetLabel: string;
  tone: GeneratorTone;
  scheduledDateLabel: string;
  summary: string;
};

const CADENCE_STEPS: ReadonlyArray<{
  offsetDays: number;
  offsetLabel: string;
  tone: GeneratorTone;
  summary: string;
}> = [
  {
    offsetDays: -3,
    offsetLabel: "-3d",
    tone: "Friendly",
    summary: "Early heads-up before due date",
  },
  {
    offsetDays: 0,
    offsetLabel: "0d",
    tone: "Friendly",
    summary: "Same-day link bump",
  },
  {
    offsetDays: 3,
    offsetLabel: "+3d",
    tone: "Friendly",
    summary: "Polite overdue check-in",
  },
  {
    offsetDays: 7,
    offsetLabel: "+7d",
    tone: "Firm",
    summary: "Firm follow-up asking for payment date",
  },
  {
    offsetDays: 14,
    offsetLabel: "+14d",
    tone: "Firm",
    summary: "Direct overdue notice",
  },
  {
    offsetDays: 30,
    offsetLabel: "+30d",
    tone: "Final notice",
    summary: "Calm final notice before pausing work",
  },
];

/**
 * Returns up to 3 subsequent automated steps after the currently selected stage,
 * showing the user the full escalating cadence PingCue can automate for them.
 */
export function buildRemainingCadencePreview(
  dueDateIso: string,
  currentStage: EmailStageId
): CadencePreviewStep[] {
  const currentPreset =
    EMAIL_STAGE_PRESETS.find((item) => item.id === currentStage) ??
    EMAIL_STAGE_PRESETS[2];

  const upcoming = CADENCE_STEPS.filter(
    (step) => step.offsetDays > currentPreset.offsetDays
  ).slice(0, 3);

  const selected = upcoming.length > 0 ? upcoming : CADENCE_STEPS.slice(-2);

  return selected.map((step) => {
    const targetIso = addDaysIsoDate(dueDateIso, step.offsetDays);
    return {
      offsetDays: step.offsetDays,
      offsetLabel: step.offsetLabel,
      tone: step.tone,
      scheduledDateLabel: targetIso ? formatReadableDate(targetIso) : step.offsetLabel,
      summary: step.summary,
    };
  });
}

export function buildGmailComposeUrl({
  to,
  subject,
  body,
}: {
  to?: string;
  subject: string;
  body: string;
}): string {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    su: subject,
    body,
  });
  const cleanTo = to?.trim() ?? "";
  if (cleanTo && SIMPLE_EMAIL_RE.test(cleanTo)) {
    params.set("to", cleanTo);
  }
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl({
  to,
  subject,
  body,
}: {
  to?: string;
  subject: string;
  body: string;
}): string {
  const cleanTo = to?.trim() ?? "";
  const recipient = cleanTo && SIMPLE_EMAIL_RE.test(cleanTo) ? cleanTo : "";
  const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return `mailto:${encodeURIComponent(recipient)}?${query}`;
}

export type InvoicePrefillData = {
  title?: string;
  client_name?: string;
  client_email?: string;
  currency?: GeneratorCurrency;
  amount?: string;
  due_date?: string;
  payment_link?: string;
  source?: string;
};

/**
 * Builds a sanitized /invoices/new URL for zero-retype handoff from free tools
 * into PingCue signup/onboarding.
 */
export function buildPrefilledNewInvoicePath(
  input: Pick<
    EmailReminderInput,
    | "projectName"
    | "clientName"
    | "clientEmail"
    | "currency"
    | "amount"
    | "dueDateIso"
    | "paymentLink"
  >
): string {
  const params = new URLSearchParams();

  const title = input.projectName.trim().slice(0, 140);
  if (title) params.set("title", title);

  const clientName = input.clientName.trim().slice(0, 120);
  if (clientName) params.set("client_name", clientName);

  const clientEmail = input.clientEmail?.trim().slice(0, 254) ?? "";
  if (clientEmail && SIMPLE_EMAIL_RE.test(clientEmail)) {
    params.set("client_email", clientEmail);
  }

  if (VALID_CURRENCIES.has(input.currency)) {
    params.set("currency", input.currency);
  }

  const cleanedAmount = input.amount.replace(/,/g, "").trim();
  const parsedAmount = Number(cleanedAmount);
  if (cleanedAmount && Number.isFinite(parsedAmount) && parsedAmount > 0) {
    params.set("amount", cleanedAmount.slice(0, 16));
  }

  if (parseIsoUtc(input.dueDateIso)) {
    params.set("due_date", input.dueDateIso);
  }

  const safeLink = sanitizePaymentLink(input.paymentLink).url;
  if (safeLink && safeLink.length <= 500) {
    params.set("payment_link", safeLink);
  }

  params.set("src", "email_generator");

  return `/invoices/new?${params.toString()}`;
}

function readSingleParam(
  params: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const raw = params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/[\x00-\x1f\x7f]/g, "").trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Strictly parses and sanitizes query params on /invoices/new before prefilling InvoiceForm.
 */
export function parseInvoicePrefillParams(
  searchParams: Record<string, string | string[] | undefined>
): InvoicePrefillData | null {
  const result: InvoicePrefillData = {};

  const title = readSingleParam(searchParams, "title");
  if (title) result.title = title.slice(0, 140);

  const clientName = readSingleParam(searchParams, "client_name");
  if (clientName) result.client_name = clientName.slice(0, 120);

  const clientEmail = readSingleParam(searchParams, "client_email");
  if (clientEmail && clientEmail.length <= 254 && SIMPLE_EMAIL_RE.test(clientEmail)) {
    result.client_email = clientEmail;
  }

  const currency = readSingleParam(searchParams, "currency")?.toUpperCase();
  if (currency && VALID_CURRENCIES.has(currency as GeneratorCurrency)) {
    result.currency = currency as GeneratorCurrency;
  }

  const amount = readSingleParam(searchParams, "amount")?.replace(/,/g, "");
  if (amount) {
    const parsed = Number(amount);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 1_000_000_000) {
      result.amount = amount.slice(0, 16);
    }
  }

  const dueDate = readSingleParam(searchParams, "due_date");
  if (dueDate && parseIsoUtc(dueDate)) {
    result.due_date = dueDate;
  }

  const rawLink = readSingleParam(searchParams, "payment_link");
  if (rawLink) {
    const safeLink = sanitizePaymentLink(rawLink).url;
    if (safeLink && safeLink.length <= 500) {
      result.payment_link = safeLink;
    }
  }

  const source = readSingleParam(searchParams, "src");
  if (source) result.source = source.slice(0, 40);

  const hasAnyField = Boolean(
    result.title ||
      result.client_name ||
      result.client_email ||
      result.amount ||
      result.due_date ||
      result.payment_link
  );

  return hasAnyField ? result : null;
}

export { CURRENCY_CONFIG };

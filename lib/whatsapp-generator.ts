export type GeneratorCurrency = "USD" | "EUR" | "GBP" | "INR";

export type GeneratorStageId =
  | "early"
  | "due"
  | "overdue_7"
  | "partial"
  | "final_30";

export type GeneratorTone = "Friendly" | "Firm" | "Final notice";

export type WhatsappStagePreset = {
  id: GeneratorStageId;
  offsetLabel: string;
  label: string;
  tone: GeneratorTone;
  description: string;
};

export const WHATSAPP_STAGE_PRESETS: readonly WhatsappStagePreset[] = [
  {
    id: "early",
    offsetLabel: "-3d",
    label: "Early heads-up",
    tone: "Friendly",
    description: "Gentle reminder a few days before the due date.",
  },
  {
    id: "due",
    offsetLabel: "0d",
    label: "Due today",
    tone: "Friendly",
    description: "Short same-day nudge with the direct payment link.",
  },
  {
    id: "overdue_7",
    offsetLabel: "+7d",
    label: "7 days overdue",
    tone: "Firm",
    description: "Direct check-in asking for payment or a confirmed date.",
  },
  {
    id: "partial",
    offsetLabel: "Partial",
    label: "Remaining balance",
    tone: "Friendly",
    description: "Follows up only on the unpaid balance after an advance.",
  },
  {
    id: "final_30",
    offsetLabel: "+30d",
    label: "Final notice",
    tone: "Final notice",
    description: "Calm, unambiguous final check-in at 30 days overdue.",
  },
] as const;

export const CURRENCY_CONFIG: Record<
  GeneratorCurrency,
  { symbol: string; locale: string; sampleAmount: string }
> = {
  USD: { symbol: "$", locale: "en-US", sampleAmount: "1200" },
  EUR: { symbol: "€", locale: "en-IE", sampleAmount: "950" },
  GBP: { symbol: "£", locale: "en-GB", sampleAmount: "850" },
  INR: { symbol: "₹", locale: "en-IN", sampleAmount: "25000" },
};

export type NormalizedPhoneResult = {
  digits: string;
  isValid: boolean;
  hint: string | null;
};

/**
 * Normalizes a phone number for WhatsApp's https://wa.me/<number> Click to Chat spec:
 * strips +, spaces, dashes, parentheses, and international 00 prefix.
 * E.164 numbers require 7 to 15 digits including country code.
 */
export function normalizeWhatsappNumber(raw: string): NormalizedPhoneResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      digits: "",
      isValid: false,
      hint: "Include country code (e.g. +1 415 555 0199 or +91 98765 43210).",
    };
  }

  let digits = trimmed.replace(/\D+/g, "");
  if (digits.startsWith("00") && digits.length > 2) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/^0+/, "");

  if (digits.length < 7) {
    return {
      digits,
      isValid: false,
      hint: "Add the full country code and phone number (7–15 digits).",
    };
  }

  if (digits.length > 15) {
    return {
      digits: digits.slice(0, 15),
      isValid: false,
      hint: "WhatsApp numbers can have at most 15 digits (E.164 format).",
    };
  }

  return {
    digits,
    isValid: true,
    hint: null,
  };
}

export type SanitizedLinkResult = {
  url: string | null;
  error: string | null;
};

/**
 * Validates an optional payment link so generated messages never emit unsafe schemes.
 */
export function sanitizePaymentLink(raw: string): SanitizedLinkResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { url: null, error: null };
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") {
      return {
        url: null,
        error: "Use a valid https:// payment link (Stripe, Wise, PayPal, Razorpay, etc.).",
      };
    }
    if (!parsed.hostname.includes(".")) {
      return {
        url: null,
        error: "Enter a full domain such as https://buy.stripe.com/...",
      };
    }
    return { url: parsed.toString(), error: null };
  } catch {
    return {
      url: null,
      error: "Payment link looks invalid. Check for spaces or typos.",
    };
  }
}

export function formatGeneratorAmount(
  rawAmount: string,
  currency: GeneratorCurrency
): string {
  const cleaned = rawAmount.replace(/,/g, "").trim();
  const parsed = Number(cleaned);
  const config = CURRENCY_CONFIG[currency];

  if (!cleaned || !Number.isFinite(parsed) || parsed <= 0) {
    return `${config.symbol}0`;
  }

  const hasFraction = Math.abs(parsed - Math.round(parsed)) > 0.0001;
  try {
    return new Intl.NumberFormat(config.locale, {
      style: "currency",
      currency,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(parsed);
  } catch {
    return `${config.symbol}${parsed.toFixed(hasFraction ? 2 : 0)}`;
  }
}

export type WhatsappReminderInput = {
  clientName: string;
  projectName: string;
  amount: string;
  currency: GeneratorCurrency;
  dueDateLabel: string;
  paymentLink: string;
  stage: GeneratorStageId;
  senderName?: string;
};

export function buildWhatsappReminderMessage(
  input: WhatsappReminderInput
): string {
  const client = input.clientName.trim() || "there";
  const project = input.projectName.trim() || "our invoice";
  const amountText = formatGeneratorAmount(input.amount, input.currency);
  const due = input.dueDateLabel.trim() || "today";
  const safeLink = sanitizePaymentLink(input.paymentLink).url;
  const sender = input.senderName?.trim();

  let core: string;
  switch (input.stage) {
    case "early":
      core = `Hi ${client}, quick heads-up that ${amountText} for ${project} is due on ${due}.`;
      break;
    case "due":
      core = `Hi ${client}, friendly reminder that ${amountText} for ${project} is due today (${due}).`;
      break;
    case "overdue_7":
      core = `Hi ${client}, following up on ${amountText} for ${project} (7 days past the ${due} due date). Could you confirm when this will be settled?`;
      break;
    case "partial":
      core = `Hi ${client}, thanks again for the earlier payment on ${project}. Checking in on the remaining ${amountText} balance (due ${due}).`;
      break;
    case "final_30":
      core = `Hi ${client}, final check-in that ${amountText} for ${project} is now 30 days overdue (originally due ${due}). Please settle today or reply with the transfer date.`;
      break;
  }

  const withLink = safeLink ? `${core} Payment link: ${safeLink}` : core;
  return sender ? `${withLink} — ${sender}` : withLink;
}

export function buildWaMeUrl(digits: string, message: string): string | null {
  if (!digits || !message.trim()) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

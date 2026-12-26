import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEmailReminderDraft,
  buildGmailComposeUrl,
  buildMailtoUrl,
  buildPrefilledNewInvoicePath,
  buildRemainingCadencePreview,
  computeDaysRelativeToDue,
  parseInvoicePrefillParams,
  suggestStageForDueDate,
} from "./email-generator.ts";

test("computeDaysRelativeToDue and suggestStageForDueDate map dates to escalation stages", () => {
  assert.equal(computeDaysRelativeToDue("2026-12-20", "2026-12-26"), 6);
  assert.equal(computeDaysRelativeToDue("2026-12-29", "2026-12-26"), -3);
  assert.equal(computeDaysRelativeToDue("bad-date", "2026-12-26"), null);

  assert.deepEqual(suggestStageForDueDate("2026-12-29", "2026-12-26"), {
    stage: "early",
    daysDelta: -3,
  });
  assert.deepEqual(suggestStageForDueDate("2026-12-26", "2026-12-26"), {
    stage: "due",
    daysDelta: 0,
  });
  assert.deepEqual(suggestStageForDueDate("2026-12-23", "2026-12-26"), {
    stage: "overdue_3",
    daysDelta: 3,
  });
  assert.deepEqual(suggestStageForDueDate("2026-12-18", "2026-12-26"), {
    stage: "overdue_7",
    daysDelta: 8,
  });
  assert.deepEqual(suggestStageForDueDate("2026-12-10", "2026-12-26"), {
    stage: "overdue_14",
    daysDelta: 16,
  });
  assert.deepEqual(suggestStageForDueDate("2026-11-20", "2026-12-26"), {
    stage: "final_30",
    daysDelta: 36,
  });
});

test("buildEmailReminderDraft customizes copy per payment rail, warmth, and blocks unsafe URLs", () => {
  const stripeDraft = buildEmailReminderDraft({
    clientName: "Maya",
    projectName: "Brand Sprint",
    amount: "1800",
    currency: "USD",
    dueDateIso: "2026-12-18",
    paymentLink: "https://buy.stripe.com/abc",
    senderName: "Alex",
    stage: "overdue_7",
    rail: "stripe",
    warmth: "warm",
  });

  assert.equal(stripeDraft.tone, "Firm");
  assert.match(stripeDraft.subject, /\$1,800/);
  assert.match(stripeDraft.body, /Stripe payment link/);
  assert.match(stripeDraft.body, /ACH\/bank transfer/);
  assert.match(stripeDraft.body, /Best,\nAlex$/);

  const upiDraft = buildEmailReminderDraft({
    clientName: "Rohan",
    projectName: "Landing Page",
    amount: "45000",
    currency: "INR",
    dueDateIso: "2026-12-20",
    paymentLink: "javascript:alert(1)",
    senderName: "Vivek",
    stage: "overdue_3",
    rail: "upi",
    warmth: "direct",
  });

  assert.match(upiDraft.body, /₹45,000/);
  assert.match(upiDraft.body, /NEFT\/IMPS/);
  assert.match(upiDraft.body, /TDS/);
  assert.equal(upiDraft.body.includes("javascript:"), false);
  assert.match(upiDraft.body, /Regards,\nVivek$/);
});

test("buildRemainingCadencePreview computes next upcoming schedule dates", () => {
  const steps = buildRemainingCadencePreview("2026-12-10", "overdue_3");
  assert.deepEqual(
    steps.map((s) => s.offsetLabel),
    ["+7d", "+14d", "+30d"]
  );
  assert.equal(steps[0].scheduledDateLabel, "Dec 17, 2026");
  assert.equal(steps[1].scheduledDateLabel, "Dec 24, 2026");
  assert.equal(steps[2].scheduledDateLabel, "Jan 9, 2027");
});

test("buildGmailComposeUrl and buildMailtoUrl encode valid recipients and skip invalid emails", () => {
  const gmail = buildGmailComposeUrl({
    to: "maya@studio.co",
    subject: "Reminder: $1,200",
    body: "Hi Maya,\nPlease pay.",
  });
  assert.ok(gmail.startsWith("https://mail.google.com/mail/?"));
  assert.match(gmail, /to=maya%40studio\.co/);
  assert.match(gmail, /su=Reminder/);

  const mailtoNoRecipient = buildMailtoUrl({
    to: "not-an-email",
    subject: "Hello",
    body: "World",
  });
  assert.equal(mailtoNoRecipient.startsWith("mailto:?subject=Hello"), true);
});

test("buildPrefilledNewInvoicePath and parseInvoicePrefillParams round-trip safely and reject bad values", () => {
  const path = buildPrefilledNewInvoicePath({
    projectName: "Q4 Retainer",
    clientName: "Maya Lin",
    clientEmail: "maya@northstar.co",
    currency: "USD",
    amount: "2,400",
    dueDateIso: "2026-12-20",
    paymentLink: "https://buy.stripe.com/retainer",
  });

  assert.ok(path.startsWith("/invoices/new?"));
  const parsedUrl = new URL(path, "https://getpingcue.com");
  const rawParams = Object.fromEntries(parsedUrl.searchParams.entries());
  const parsed = parseInvoicePrefillParams(rawParams);

  assert.deepEqual(parsed, {
    title: "Q4 Retainer",
    client_name: "Maya Lin",
    client_email: "maya@northstar.co",
    currency: "USD",
    amount: "2400",
    due_date: "2026-12-20",
    payment_link: "https://buy.stripe.com/retainer",
    source: "email_generator",
  });

  const unsafe = parseInvoicePrefillParams({
    client_email: "bad-email",
    currency: "BTC",
    amount: "-50",
    due_date: "not-a-date",
    payment_link: "javascript:alert(1)",
  });
  assert.equal(unsafe, null);
});

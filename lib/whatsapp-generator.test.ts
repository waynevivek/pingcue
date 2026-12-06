import assert from "node:assert/strict";
import test from "node:test";
import {
  buildWaMeUrl,
  buildWhatsappReminderMessage,
  formatGeneratorAmount,
  normalizeWhatsappNumber,
  sanitizePaymentLink,
} from "./whatsapp-generator.ts";

test("normalizeWhatsappNumber strips formatting and validates E.164 digit bounds", () => {
  assert.deepEqual(normalizeWhatsappNumber("+1 (415) 555-0199"), {
    digits: "14155550199",
    isValid: true,
    hint: null,
  });
  assert.deepEqual(normalizeWhatsappNumber("0091 98765-43210"), {
    digits: "919876543210",
    isValid: true,
    hint: null,
  });
  assert.equal(normalizeWhatsappNumber("12345").isValid, false);
  assert.equal(normalizeWhatsappNumber("").isValid, false);
  assert.equal(normalizeWhatsappNumber("+123456789012345678").isValid, false);
});

test("sanitizePaymentLink allows https URLs and blocks unsafe schemes", () => {
  assert.equal(
    sanitizePaymentLink("https://buy.stripe.com/test").url,
    "https://buy.stripe.com/test"
  );
  assert.equal(
    sanitizePaymentLink("buy.stripe.com/abc").url,
    "https://buy.stripe.com/abc"
  );
  assert.equal(sanitizePaymentLink("javascript:alert(1)").url, null);
  assert.ok(sanitizePaymentLink("javascript:alert(1)").error);
  assert.equal(sanitizePaymentLink("http://insecure.example").url, null);
  assert.deepEqual(sanitizePaymentLink(""), { url: null, error: null });
});

test("formatGeneratorAmount formats USD, EUR, GBP, and INR cleanly", () => {
  assert.equal(formatGeneratorAmount("1200", "USD"), "$1,200");
  assert.equal(formatGeneratorAmount("25000", "INR"), "₹25,000");
  assert.equal(formatGeneratorAmount("950.5", "EUR"), "€950.50");
  assert.equal(formatGeneratorAmount("850", "GBP"), "£850");
  assert.equal(formatGeneratorAmount("", "USD"), "$0");
});

test("buildWhatsappReminderMessage and buildWaMeUrl produce encoded links across stages", () => {
  const msg = buildWhatsappReminderMessage({
    clientName: "Maya",
    projectName: "Brand Sprint",
    amount: "1200",
    currency: "USD",
    dueDateLabel: "Dec 10",
    paymentLink: "https://buy.stripe.com/example",
    stage: "overdue_7",
    senderName: "Alex",
  });

  assert.match(msg, /Hi Maya/);
  assert.match(msg, /\$1,200/);
  assert.match(msg, /7 days past/);
  assert.match(msg, /https:\/\/buy\.stripe\.com\/example/);
  assert.match(msg, /— Alex$/);

  const partial = buildWhatsappReminderMessage({
    clientName: "Rohan",
    projectName: "Landing Page",
    amount: "15000",
    currency: "INR",
    dueDateLabel: "Dec 15",
    paymentLink: "javascript:alert(1)",
    stage: "partial",
  });
  assert.match(partial, /remaining ₹15,000 balance/);
  assert.equal(partial.includes("javascript:"), false);

  const waUrl = buildWaMeUrl("14155550199", msg);
  assert.ok(waUrl?.startsWith("https://wa.me/14155550199?text="));
  assert.equal(buildWaMeUrl("", msg), null);
});

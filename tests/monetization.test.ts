import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  getConfigurablePlans,
  getReferralRewardCredits,
} from "../src/lib/billing/plans.ts";
import { RazorpayPaymentProvider } from "../src/lib/payments/providers/razorpay.ts";
import { getPaymentProvider } from "../src/lib/payments/registry.ts";
import {
  detectCountryFromRequest,
  getRegionProfileForCountry,
  inferCountryFromTimezone,
} from "../src/lib/billing/regions.ts";
import { ALL_ERA_EVENT_NAMES, ERA_EVENTS } from "../src/lib/analytics/events.ts";
import {
  buildAuthWithNextHref,
  buildChallengeShareMessage,
  buildChallengeShareUrl,
  buildInstagramStoryCaption,
  buildRecreateHref,
} from "../src/lib/viral/challenge.ts";

test("Configurable plans support default and env-overridden INR pricing & credits", () => {
  const prevStarterPrice = process.env.ERA_STARTER_PRICE_INR;
  const prevStarterCredits = process.env.ERA_STARTER_CREDITS;
  const prevRefCredits = process.env.ERA_REFERRAL_REWARD_CREDITS;

  try {
    delete process.env.ERA_STARTER_PRICE_INR;
    delete process.env.ERA_STARTER_CREDITS;
    delete process.env.ERA_REFERRAL_REWARD_CREDITS;

    const defaults = getConfigurablePlans();
    assert.equal(defaults.free.credits, 1);
    assert.equal(defaults.starter.priceInr, 49);
    assert.equal(defaults.starter.credits, 5);
    assert.equal(defaults.premium.priceInr, 99);
    assert.equal(defaults.premium.credits, 15);
    assert.equal(defaults.era_plus.priceInr, 199);
    assert.equal(defaults.era_plus.exclusiveTemplates, true);
    assert.equal(defaults.era_plus.premiumCollections, true);
    assert.equal(getReferralRewardCredits(), 2);

    process.env.ERA_STARTER_PRICE_INR = "59";
    process.env.ERA_STARTER_CREDITS = "8";
    process.env.ERA_REFERRAL_REWARD_CREDITS = "3";

    const overridden = getConfigurablePlans();
    assert.equal(overridden.starter.priceInr, 59);
    assert.equal(overridden.starter.credits, 8);
    assert.equal(getReferralRewardCredits(), 3);
  } finally {
    if (prevStarterPrice !== undefined)
      process.env.ERA_STARTER_PRICE_INR = prevStarterPrice;
    else delete process.env.ERA_STARTER_PRICE_INR;
    if (prevStarterCredits !== undefined)
      process.env.ERA_STARTER_CREDITS = prevStarterCredits;
    else delete process.env.ERA_STARTER_CREDITS;
    if (prevRefCredits !== undefined)
      process.env.ERA_REFERRAL_REWARD_CREDITS = prevRefCredits;
    else delete process.env.ERA_REFERRAL_REWARD_CREDITS;
  }
});

test("RazorpayPaymentProvider verifies valid HMAC signatures and rejects tampered payloads", () => {
  const prevKeyId = process.env.RAZORPAY_KEY_ID;
  const prevSecret = process.env.RAZORPAY_KEY_SECRET;
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  try {
    process.env.RAZORPAY_KEY_ID = "rzp_test_123";
    process.env.RAZORPAY_KEY_SECRET = "secret_abc_999";
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test_555";

    const provider = new RazorpayPaymentProvider();
    assert.equal(provider.isConfigured(), true);

    const orderId = "order_Test123";
    const paymentId = "pay_Test456";
    const validSig = createHmac("sha256", "secret_abc_999")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    assert.equal(
      provider.verifyCheckoutSignature({ orderId, paymentId, signature: validSig }),
      true
    );
    assert.equal(
      provider.verifyCheckoutSignature({
        orderId,
        paymentId,
        signature: "0".repeat(64),
      }),
      false
    );

    const rawWebhook = JSON.stringify({ event: "payment.captured" });
    const validWebhookSig = createHmac("sha256", "whsec_test_555")
      .update(rawWebhook)
      .digest("hex");

    assert.equal(provider.verifyWebhookSignature(rawWebhook, validWebhookSig), true);
    assert.equal(provider.verifyWebhookSignature(rawWebhook, "tampered"), false);
  } finally {
    if (prevKeyId !== undefined) process.env.RAZORPAY_KEY_ID = prevKeyId;
    else delete process.env.RAZORPAY_KEY_ID;
    if (prevSecret !== undefined) process.env.RAZORPAY_KEY_SECRET = prevSecret;
    else delete process.env.RAZORPAY_KEY_SECRET;
    if (prevWebhookSecret !== undefined)
      process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    else delete process.env.RAZORPAY_WEBHOOK_SECRET;
  }
});

test("Payment registry exposes Razorpay only and rejects unsupported providers", () => {
  const rzp = getPaymentProvider("razorpay");
  assert.equal(rzp.name, "razorpay");
  assert.throws(
    () => getPaymentProvider("stripe" as never),
    /not supported/i
  );
});

test("Analytics event catalog includes all 15 core & viral funnel events", () => {
  assert.equal(ALL_ERA_EVENT_NAMES.length, 15);
  assert.ok(ALL_ERA_EVENT_NAMES.includes(ERA_EVENTS.LANDING_PAGE_VISITED));
  assert.ok(ALL_ERA_EVENT_NAMES.includes(ERA_EVENTS.USER_SIGNED_UP));
  assert.ok(ALL_ERA_EVENT_NAMES.includes(ERA_EVENTS.STORY_SHARED));
  assert.ok(ALL_ERA_EVENT_NAMES.includes(ERA_EVENTS.CHALLENGE_CREATED));
  assert.ok(ALL_ERA_EVENT_NAMES.includes(ERA_EVENTS.CHALLENGE_ACCEPTED));
  assert.ok(ALL_ERA_EVENT_NAMES.includes(ERA_EVENTS.CREDIT_PURCHASED));
  assert.ok(ALL_ERA_EVENT_NAMES.includes(ERA_EVENTS.SUBSCRIPTION_CONVERTED));
});

test("Regional PPP pricing scales prices by country/currency and detects geo headers", () => {
  const us = getConfigurablePlans("US");
  assert.equal(us.starter.currency, "USD");
  assert.equal(us.starter.priceDisplay, "$2.99");
  assert.equal(us.starter.amountSubunits, 299);
  assert.equal(us.era_plus.priceDisplay, "$12.99");
  assert.equal(us.starter.pppTier, "developed");

  const uk = getConfigurablePlans("GB");
  assert.equal(uk.starter.currency, "GBP");
  assert.equal(uk.starter.priceDisplay, "£2.49");

  const de = getConfigurablePlans("DE");
  assert.equal(de.starter.currency, "EUR");
  assert.equal(de.premium.priceDisplay, "€6.49");

  const br = getConfigurablePlans("BR");
  assert.equal(br.starter.currency, "USD");
  assert.equal(br.starter.pppTier, "emerging");
  assert.equal(br.starter.priceDisplay, "$1.49");
  assert.equal(br.era_plus.priceDisplay, "$5.99");

  const india = getConfigurablePlans("IN");
  assert.equal(india.starter.currency, "INR");
  assert.equal(india.starter.priceDisplay, "₹49");

  const reqWithVercel = new Request("https://era.studio/api/billing/plans", {
    headers: { "x-vercel-ip-country": "GB" },
  });
  assert.equal(detectCountryFromRequest(reqWithVercel), "GB");

  const reqWithCookie = new Request("https://era.studio/api/billing/plans", {
    headers: { cookie: "era_country=DE", "x-vercel-ip-country": "US" },
  });
  assert.equal(detectCountryFromRequest(reqWithCookie), "DE");
  assert.equal(getRegionProfileForCountry("FR").profile.currency, "EUR");
  assert.equal(inferCountryFromTimezone("America/New_York"), "US");
  assert.equal(inferCountryFromTimezone("Asia/Kolkata"), "IN");
});

test("Viral Friend Challenge, Recreate & Instagram Story URL helpers preserve attribution and styles", () => {
  const challengePublicUrl = buildChallengeShareUrl({
    origin: "https://era.studio/",
    shareSlug: "era-abc123",
    templateSlug: "cyberpunk",
    challengerName: "@Aarav_R",
    referralCode: "era2026",
  });
  assert.equal(
    challengePublicUrl,
    "https://era.studio/share/era-abc123?challenge=1&challenger=Aarav_R&ref=ERA2026"
  );

  const challengeDirectUrl = buildChallengeShareUrl({
    origin: "https://era.studio",
    templateSlug: "bollywood",
    challengerName: "Maya",
    referralCode: "maya99",
    aspectRatio: "9:16",
  });
  assert.equal(
    challengeDirectUrl,
    "https://era.studio/create?style=bollywood&ratio=9%3A16&ref=MAYA99&challenge=1&challenger=Maya"
  );

  const recreateUrl = buildRecreateHref({
    templateSlug: "editorial",
    referralCode: "bad code!",
    isChallenge: true,
    challengerName: "@Zara",
    shareSlug: "era-9988",
  });
  assert.equal(
    recreateUrl,
    "/create?style=editorial&challenge=1&challenger=Zara&share=era-9988"
  );

  const msg = buildChallengeShareMessage({
    templateName: "Cyberpunk universe",
    challengerName: "Aarav_R",
    challengeUrl: challengePublicUrl,
    rewardCredits: 2,
  });
  assert.ok(msg.includes("@Aarav_R challenged you"));
  assert.ok(msg.includes(challengePublicUrl));

  const caption = buildInstagramStoryCaption({
    templateName: "Cyberpunk universe",
    shareUrl: "https://era.studio/share/era-abc123",
    referralCode: "era2026",
    isChallenge: true,
  });
  assert.ok(caption.includes("Code: ERA2026"));
  assert.ok(caption.includes("challenge"));

  assert.equal(
    buildAuthWithNextHref("/register", "/create?style=cyberpunk&challenge=1", "era2026"),
    "/register?next=%2Fcreate%3Fstyle%3Dcyberpunk%26challenge%3D1&ref=ERA2026"
  );
  assert.equal(ERA_EVENTS.CHALLENGE_CREATED, "challenge_created");
  assert.equal(ERA_EVENTS.CHALLENGE_ACCEPTED, "challenge_accepted");
  assert.equal(ERA_EVENTS.STORY_SHARED, "story_shared");
});

import {
  formatRegionalPrice,
  getRegionProfileForCountry,
  type PppTier,
  type SupportedCurrency,
} from "./regions.ts";

export type BillingPlanId = "free" | "starter" | "premium" | "era_plus";

export interface PlanDefinition {
  id: BillingPlanId;
  name: string;
  priceInr: number;
  localPrice: number;
  amountSubunits: number;
  currency: SupportedCurrency;
  currencySymbol: string;
  priceDisplay: string;
  countryCode: string;
  regionLabel: string;
  pppTier: PppTier;
  cadence: string;
  credits: number;
  badge?: string;
  highlighted?: boolean;
  tagline: string;
  exclusiveTemplates: boolean;
  premiumCollections: boolean;
  features: string[];
  ctaLabel: string;
}

function readIntEnv(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : fallback;
}

export function getConfigurablePlans(
  countryCode = "IN"
): Record<BillingPlanId, PlanDefinition> {
  const freeCredits = readIntEnv("ERA_FREE_INTRO_CREDITS", 1);
  const starterPriceInr = readIntEnv("ERA_STARTER_PRICE_INR", 49);
  const starterCredits = readIntEnv("ERA_STARTER_CREDITS", 5);
  const premiumPriceInr = readIntEnv("ERA_PREMIUM_PRICE_INR", 99);
  const premiumCredits = readIntEnv("ERA_PREMIUM_CREDITS", 15);
  const plusPriceInr = readIntEnv("ERA_PLUS_PRICE_INR", 199);
  const plusCredits = readIntEnv("ERA_PLUS_CREDITS", 40);

  const resolved = getRegionProfileForCountry(countryCode);
  const { profile } = resolved;

  const isDomestic = profile.currency === "INR";
  const starterLocal = isDomestic ? starterPriceInr : profile.prices.starter;
  const premiumLocal = isDomestic ? premiumPriceInr : profile.prices.premium;
  const plusLocal = isDomestic ? plusPriceInr : profile.prices.era_plus;

  const format = (amt: number) =>
    formatRegionalPrice(amt, profile.currency, profile.currencySymbol);

  return {
    free: {
      id: "free",
      name: "Free",
      priceInr: 0,
      localPrice: 0,
      amountSubunits: 0,
      currency: profile.currency,
      currencySymbol: profile.currencySymbol,
      priceDisplay: format(0),
      countryCode: resolved.countryCode,
      regionLabel: profile.regionLabel,
      pppTier: profile.pppTier,
      cadence: "first try free",
      credits: freeCredits,
      tagline: "Your first AI transformation on us—test any style right away.",
      exclusiveTemplates: false,
      premiumCollections: false,
      features: [
        `${freeCredits} free introductory credit`,
        "Access to trending styles & Friend Challenges",
        "Private encrypted photo storage",
        "Instagram Story export cards",
      ],
      ctaLabel: "Try Free First",
    },
    starter: {
      id: "starter",
      name: "Starter",
      priceInr: starterPriceInr,
      localPrice: starterLocal,
      amountSubunits: Math.round(starterLocal * 100),
      currency: profile.currency,
      currencySymbol: profile.currencySymbol,
      priceDisplay: format(starterLocal),
      countryCode: resolved.countryCode,
      regionLabel: profile.regionLabel,
      pppTier: profile.pppTier,
      cadence: "one-time pack",
      credits: starterCredits,
      tagline: "Low-cost starter pack—try 5 looks with zero subscription.",
      exclusiveTemplates: false,
      premiumCollections: false,
      features: [
        `${starterCredits} transformation credits`,
        "Access to standard trending styles",
        "Instagram Story & Before/After exports",
        "Private upload deletion controls",
      ],
      ctaLabel: `Get ${starterCredits} Credits`,
    },
    premium: {
      id: "premium",
      name: "Premium",
      priceInr: premiumPriceInr,
      localPrice: premiumLocal,
      amountSubunits: Math.round(premiumLocal * 100),
      currency: profile.currency,
      currencySymbol: profile.currencySymbol,
      priceDisplay: format(premiumLocal),
      countryCode: resolved.countryCode,
      regionLabel: profile.regionLabel,
      pppTier: profile.pppTier,
      cadence: "one-time pack",
      credits: premiumCredits,
      badge: "Best Value · Primary Pick",
      highlighted: true,
      tagline:
        "Our best one-time value—15 transformations for friend challenges & Instagram Stories.",
      exclusiveTemplates: false,
      premiumCollections: true,
      features: [
        `${premiumCredits} transformation credits (best per-look rate)`,
        "Priority generation queue",
        "Premium saved collections unlocked",
        "Watermarked IG Story & Friend Challenge links",
      ],
      ctaLabel: `Unlock ${premiumCredits} Credits`,
    },
    era_plus: {
      id: "era_plus",
      name: "ERA Plus",
      priceInr: plusPriceInr,
      localPrice: plusLocal,
      amountSubunits: Math.round(plusLocal * 100),
      currency: profile.currency,
      currencySymbol: profile.currencySymbol,
      priceDisplay: format(plusLocal),
      countryCode: resolved.countryCode,
      regionLabel: profile.regionLabel,
      pppTier: profile.pppTier,
      cadence: "/ month",
      credits: plusCredits,
      badge: "Optional Pass",
      tagline:
        "Optional monthly pass for repeat creators who drop new looks every week.",
      exclusiveTemplates: true,
      premiumCollections: true,
      features: [
        `${plusCredits} monthly generation credits`,
        "Exclusive templates (2099 Chrome Icon, Fantasy Hero)",
        "Unlimited premium collections & organization",
        "Priority queue & early trend drops",
      ],
      ctaLabel: "Join ERA Plus",
    },
  };
}

export function getReferralRewardCredits(): number {
  return readIntEnv("ERA_REFERRAL_REWARD_CREDITS", 2);
}

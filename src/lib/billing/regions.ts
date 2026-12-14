export type SupportedCurrency =
  | "INR"
  | "USD"
  | "EUR"
  | "GBP"
  | "CAD"
  | "AUD"
  | "SGD"
  | "AED";

export type PppTier = "domestic" | "emerging" | "developed";

export interface RegionalPriceTable {
  free: number;
  starter: number;
  premium: number;
  era_plus: number;
}

export interface RegionProfile {
  regionCode: string;
  regionLabel: string;
  currency: SupportedCurrency;
  currencySymbol: string;
  pppTier: PppTier;
  prices: RegionalPriceTable;
}

export interface SelectableCountryOption {
  code: string;
  label: string;
  currency: SupportedCurrency;
}

const EUROZONE_COUNTRIES = new Set([
  "AT",
  "BE",
  "CY",
  "DE",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "PT",
  "SI",
  "SK",
]);

const EMERGING_PPP_COUNTRIES = new Set([
  "AR",
  "BD",
  "BR",
  "CL",
  "CO",
  "EG",
  "ID",
  "KE",
  "LK",
  "MX",
  "MY",
  "NG",
  "NP",
  "PE",
  "PH",
  "PK",
  "TH",
  "TR",
  "VN",
  "ZA",
]);

const REGION_PROFILES: Record<string, RegionProfile> = {
  IN: {
    regionCode: "IN",
    regionLabel: "India",
    currency: "INR",
    currencySymbol: "₹",
    pppTier: "domestic",
    prices: { free: 0, starter: 49, premium: 99, era_plus: 199 },
  },
  US: {
    regionCode: "US",
    regionLabel: "United States",
    currency: "USD",
    currencySymbol: "$",
    pppTier: "developed",
    prices: { free: 0, starter: 2.99, premium: 6.99, era_plus: 12.99 },
  },
  GB: {
    regionCode: "GB",
    regionLabel: "United Kingdom",
    currency: "GBP",
    currencySymbol: "£",
    pppTier: "developed",
    prices: { free: 0, starter: 2.49, premium: 5.49, era_plus: 9.99 },
  },
  EU: {
    regionCode: "EU",
    regionLabel: "Europe (Eurozone)",
    currency: "EUR",
    currencySymbol: "€",
    pppTier: "developed",
    prices: { free: 0, starter: 2.99, premium: 6.49, era_plus: 11.99 },
  },
  CA: {
    regionCode: "CA",
    regionLabel: "Canada",
    currency: "CAD",
    currencySymbol: "C$",
    pppTier: "developed",
    prices: { free: 0, starter: 3.99, premium: 8.99, era_plus: 16.99 },
  },
  AU: {
    regionCode: "AU",
    regionLabel: "Australia",
    currency: "AUD",
    currencySymbol: "A$",
    pppTier: "developed",
    prices: { free: 0, starter: 4.49, premium: 9.99, era_plus: 18.99 },
  },
  SG: {
    regionCode: "SG",
    regionLabel: "Singapore",
    currency: "SGD",
    currencySymbol: "S$",
    pppTier: "developed",
    prices: { free: 0, starter: 3.99, premium: 8.99, era_plus: 16.99 },
  },
  AE: {
    regionCode: "AE",
    regionLabel: "United Arab Emirates",
    currency: "AED",
    currencySymbol: "AED ",
    pppTier: "developed",
    prices: { free: 0, starter: 9.99, premium: 24.99, era_plus: 44.99 },
  },
  EMERGING: {
    regionCode: "EMERGING",
    regionLabel: "Emerging Markets (PPP)",
    currency: "USD",
    currencySymbol: "$",
    pppTier: "emerging",
    prices: { free: 0, starter: 1.49, premium: 2.99, era_plus: 5.99 },
  },
  GLOBAL: {
    regionCode: "GLOBAL",
    regionLabel: "International",
    currency: "USD",
    currencySymbol: "$",
    pppTier: "developed",
    prices: { free: 0, starter: 2.99, premium: 6.99, era_plus: 12.99 },
  },
};

export const SELECTABLE_COUNTRIES: SelectableCountryOption[] = [
  { code: "IN", label: "India (INR ₹)", currency: "INR" },
  { code: "US", label: "United States (USD $)", currency: "USD" },
  { code: "GB", label: "United Kingdom (GBP £)", currency: "GBP" },
  { code: "DE", label: "Europe · Eurozone (EUR €)", currency: "EUR" },
  { code: "CA", label: "Canada (CAD C$)", currency: "CAD" },
  { code: "AU", label: "Australia (AUD A$)", currency: "AUD" },
  { code: "SG", label: "Singapore (SGD S$)", currency: "SGD" },
  { code: "AE", label: "UAE (AED)", currency: "AED" },
  { code: "BR", label: "Brazil / LatAm / SE Asia PPP (USD $)", currency: "USD" },
];

export function normalizeCountryCode(raw?: string | null): string | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(upper) ? upper : null;
}

export function getRegionProfileForCountry(countryCode?: string | null): {
  countryCode: string;
  profile: RegionProfile;
} {
  const code = normalizeCountryCode(countryCode) ?? "IN";

  if (code === "IN") return { countryCode: code, profile: REGION_PROFILES.IN };
  if (code === "US") return { countryCode: code, profile: REGION_PROFILES.US };
  if (code === "GB") return { countryCode: code, profile: REGION_PROFILES.GB };
  if (code === "CA") return { countryCode: code, profile: REGION_PROFILES.CA };
  if (code === "AU") return { countryCode: code, profile: REGION_PROFILES.AU };
  if (code === "SG") return { countryCode: code, profile: REGION_PROFILES.SG };
  if (code === "AE") return { countryCode: code, profile: REGION_PROFILES.AE };
  if (EUROZONE_COUNTRIES.has(code)) {
    return { countryCode: code, profile: REGION_PROFILES.EU };
  }
  if (EMERGING_PPP_COUNTRIES.has(code)) {
    return { countryCode: code, profile: REGION_PROFILES.EMERGING };
  }

  return { countryCode: code, profile: REGION_PROFILES.GLOBAL };
}

export function formatRegionalPrice(
  amount: number,
  currency: SupportedCurrency,
  symbol: string
): string {
  if (amount === 0) {
    return `${symbol}0`;
  }
  if (currency === "INR") {
    return `${symbol}${Math.round(amount)}`;
  }
  return `${symbol}${amount.toFixed(2)}`;
}

/**
 * Resolves country from query param, explicit cookie override, edge CDN geo headers
 * (Vercel / Cloudflare / CloudFront), or Accept-Language locale.
 */
export function detectCountryFromRequest(
  request: Request,
  explicitOverride?: string | null
): string {
  const explicit = normalizeCountryCode(explicitOverride);
  if (explicit) return explicit;

  try {
    const url = new URL(request.url);
    const queryCountry = normalizeCountryCode(url.searchParams.get("country"));
    if (queryCountry) return queryCountry;
  } catch {
    // Ignore malformed request URL in unit tests.
  }

  const cookieHeader = request.headers.get("cookie") || "";
  const cookieMatch = cookieHeader.match(/(?:^|;\s*)era_country=([A-Za-z]{2})\b/);
  const cookieCountry = normalizeCountryCode(cookieMatch?.[1]);
  if (cookieCountry) return cookieCountry;

  const geoHeaders = [
    "x-vercel-ip-country",
    "cf-ipcountry",
    "cloudfront-viewer-country",
    "x-country-code",
  ];
  for (const name of geoHeaders) {
    const val = normalizeCountryCode(request.headers.get(name));
    if (val && val !== "XX" && val !== "T1") {
      return val;
    }
  }

  const acceptLang = request.headers.get("accept-language") || "";
  const localeMatch = acceptLang.match(/\b[a-z]{2}[-_]([A-Z]{2})\b/);
  const langCountry = normalizeCountryCode(localeMatch?.[1]);
  if (langCountry) return langCountry;

  return "IN";
}

/**
 * Best-effort browser timezone -> country guess when no CDN geo header or cookie exists.
 */
export function inferCountryFromTimezone(timeZone?: string | null): string {
  const tz = (timeZone || "").trim();
  if (!tz) return "IN";
  if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "IN";
  if (tz === "Europe/London") return "GB";
  if (tz === "Asia/Singapore") return "SG";
  if (tz === "Asia/Dubai") return "AE";
  if (tz.startsWith("Australia/")) return "AU";
  if (
    tz === "America/Toronto" ||
    tz === "America/Vancouver" ||
    tz === "America/Montreal" ||
    tz === "America/Edmonton"
  ) {
    return "CA";
  }
  if (tz === "America/Sao_Paulo" || tz === "America/Mexico_City") return "BR";
  if (tz.startsWith("Asia/Jakarta") || tz.startsWith("Asia/Manila")) return "ID";
  if (tz.startsWith("Europe/")) return "DE";
  if (tz.startsWith("America/")) return "US";
  return "US";
}

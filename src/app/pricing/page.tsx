"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Globe,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEra } from "@/context/EraContext";
import { getConfigurablePlans, type PlanDefinition } from "@/lib/billing/plans";
import {
  inferCountryFromTimezone,
  SELECTABLE_COUNTRIES,
  type SelectableCountryOption,
} from "@/lib/billing/regions";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: unknown) => void) => void;
    };
  }
}

const COMPARISON_ROWS = [
  {
    feature: "Portrait Credits",
    free: "1 intro credit",
    starter: "5 credits",
    premium: "15 credits",
    plus: "40 / month",
  },
  {
    feature: "Exclusive Templates",
    free: "Standard",
    starter: "Standard",
    premium: "Standard",
    plus: "Included",
  },
  {
    feature: "Premium Collections",
    free: "Basic",
    starter: "Basic",
    premium: "Included",
    plus: "Unlimited",
  },
  {
    feature: "Viral Sharing & Exports",
    free: "Story & Square",
    starter: "Story & Square",
    premium: "Story & Square",
    plus: "Story & Square",
  },
  {
    feature: "Priority Queue",
    free: "Standard",
    starter: "Standard",
    premium: "Priority",
    plus: "Instant Priority",
  },
];

export default function PricingPage() {
  const router = useRouter();
  const { user, profile, refreshAccountData, showToast } = useEra();
  const [countryCode, setCountryCode] = useState<string>("IN");
  const [regionLabel, setRegionLabel] = useState<string>("India");
  const [currency, setCurrency] = useState<string>("INR");
  const [pppTier, setPppTier] = useState<"domestic" | "emerging" | "developed">(
    "domestic"
  );
  const [selectableCountries, setSelectableCountries] = useState<
    SelectableCountryOption[]
  >(SELECTABLE_COUNTRIES);
  const [plans, setPlans] = useState<PlanDefinition[]>(() =>
    Object.values(getConfigurablePlans("IN"))
  );
  const [checkoutStatus, setCheckoutStatus] = useState<{
    provider?: "razorpay";
    ready: boolean;
    mode: "test" | "live" | "unconfigured";
  } | null>(null);
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [verifiedSuccess, setVerifiedSuccess] = useState<string | null>(null);

  const loadBillingForCountry = async (explicitCode?: string) => {
    const query = explicitCode
      ? `?country=${encodeURIComponent(explicitCode)}`
      : "";
    const res = await fetch(`/api/billing/plans${query}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      countryCode?: string;
      regionLabel?: string;
      currency?: string;
      pppTier?: "domestic" | "emerging" | "developed";
      selectableCountries?: SelectableCountryOption[];
      plans?: PlanDefinition[];
      checkout?: {
        provider?: "razorpay";
        ready: boolean;
        mode: "test" | "live" | "unconfigured";
      };
    };
    if (data.countryCode) {
      setCountryCode(data.countryCode);
    }
    if (data.regionLabel) setRegionLabel(data.regionLabel);
    if (data.currency) setCurrency(data.currency);
    if (data.pppTier) setPppTier(data.pppTier);
    if (data.selectableCountries) {
      setSelectableCountries(data.selectableCountries);
    }
    if (data.plans) setPlans(data.plans);
    if (data.checkout) {
      setCheckoutStatus(data.checkout);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const queryCountry = params.get("country");
    const hasCookie = /(?:^|;\s*)era_country=([A-Za-z]{2})\b/.test(
      document.cookie
    );
    const initialCountry =
      queryCountry ||
      (hasCookie
        ? undefined
        : inferCountryFromTimezone(
            Intl.DateTimeFormat().resolvedOptions().timeZone
          ));
    if (queryCountry) {
      document.cookie = `era_country=${queryCountry.toUpperCase()}; path=/; max-age=2592000; samesite=lax`;
    }

    const query = initialCountry
      ? `?country=${encodeURIComponent(initialCountry)}`
      : "";
    fetch(`/api/billing/plans${query}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            countryCode?: string;
            regionLabel?: string;
            currency?: string;
            pppTier?: "domestic" | "emerging" | "developed";
            selectableCountries?: SelectableCountryOption[];
            plans?: PlanDefinition[];
            checkout?: {
              provider?: "razorpay";
              ready: boolean;
              mode: "test" | "live" | "unconfigured";
            };
          } | null
        ) => {
          if (cancelled || !data) return;
          if (data.countryCode) {
            setCountryCode(data.countryCode);
          }
          if (data.regionLabel) setRegionLabel(data.regionLabel);
          if (data.currency) setCurrency(data.currency);
          if (data.pppTier) setPppTier(data.pppTier);
          if (data.selectableCountries) {
            setSelectableCountries(data.selectableCountries);
          }
          if (data.plans) setPlans(data.plans);
          if (data.checkout) {
            setCheckoutStatus(data.checkout);
          }
        }
      )
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const ensureRazorpayLoaded = (): Promise<boolean> => {
    if (typeof window === "undefined") return Promise.resolve(false);
    if (window.Razorpay) return Promise.resolve(true);

    return new Promise((resolve) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      if (existing) {
        existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), {
          once: true,
        });
        existing.addEventListener("error", () => resolve(false), { once: true });
        setTimeout(() => resolve(Boolean(window.Razorpay)), 3500);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleSelectPlan = async (planId: PlanDefinition["id"]) => {
    setCheckoutError(null);
    setVerifiedSuccess(null);

    if (planId === "free") {
      router.push("/create");
      return;
    }

    if (!user) {
      router.push("/login?next=/pricing");
      return;
    }

    setBusyTier(planId);

    try {
      const orderRes = await fetch("/api/payments/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, provider: "razorpay", countryCode }),
      });

      const orderData = (await orderRes.json()) as {
        orderId?: string;
        amountSubunits?: number;
        currency?: string;
        publicKey?: string;
        planName?: string;
        credits?: number;
        error?: string;
      };

      if (!orderRes.ok || !orderData.orderId || !orderData.publicKey) {
        setCheckoutError(
          orderData.error || "Unable to initialize Razorpay payment order."
        );
        setBusyTier(null);
        return;
      }

      const scriptReady = await ensureRazorpayLoaded();
      if (!scriptReady || !window.Razorpay) {
        setCheckoutError(
          "Could not load Razorpay Checkout script. Please check your network connection and retry."
        );
        setBusyTier(null);
        return;
      }

      const currentOrderId = orderData.orderId;
      const rzp = new window.Razorpay({
        key: orderData.publicKey,
        amount: orderData.amountSubunits,
        currency: orderData.currency || "INR",
        name: "ERA Studio",
        image: `${window.location.origin}/images/era-logo.png`,
        description: `${orderData.planName} (${orderData.credits} credits)`,
        order_id: currentOrderId,
        prefill: {
          email: profile?.email || user.email || "",
          name: profile?.username || "",
        },
        theme: { color: "#e5c99b" },
        modal: {
          ondismiss: () => {
            setBusyTier(null);
            fetch("/api/payments/fail", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: currentOrderId,
                reason: "Checkout closed before payment completion.",
              }),
            }).catch(() => undefined);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                provider: "razorpay",
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json()) as {
              verified?: boolean;
              credits?: number;
              error?: string;
            };

            if (!verifyRes.ok || !verifyData.verified) {
              setCheckoutError(
                verifyData.error ||
                  "Server-side payment signature verification failed."
              );
              return;
            }

            await refreshAccountData();
            setVerifiedSuccess(
              `${orderData.planName} verified! Your balance is now ${verifyData.credits ?? "updated"} credits.`
            );
            showToast("Payment verified and credits added");
          } finally {
            setBusyTier(null);
          }
        },
      });

      rzp.on("payment.failed", (resp: unknown) => {
        const errObj = (
          resp as { error?: { description?: string; metadata?: { payment_id?: string } } }
        )?.error;
        const description =
          errObj?.description || "Payment failed or was cancelled.";
        setCheckoutError(description);
        setBusyTier(null);
        fetch("/api/payments/fail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: currentOrderId,
            paymentId: errObj?.metadata?.payment_id,
            reason: description,
          }),
        }).catch(() => undefined);
      });

      rzp.open();
    } catch {
      setCheckoutError("Unable to start checkout right now.");
      setBusyTier(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <SectionEyebrow>Transparent Creator Pricing</SectionEyebrow>
          <h1 className="mt-4 font-editorial text-5xl sm:text-7xl">
            Every ERA,{" "}
            <span className="italic text-[#e5c99b]">student-friendly.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#9c9aa6] sm:text-base">
            Start with one free introductory transformation, or unlock scaled{" "}
            {regionLabel} ({currency}) creator packs with automated checkout.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <label className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#141418] px-3.5 py-1.5 text-xs text-[#d6d3de]">
              <Globe className="h-3.5 w-3.5 text-[#e5c99b]" />
              <select
                aria-label="Country and Currency"
                value={countryCode}
                onChange={(e) => {
                  const next = e.target.value;
                  document.cookie = `era_country=${next}; path=/; max-age=2592000; samesite=lax`;
                  setCountryCode(next);
                  setPlans(Object.values(getConfigurablePlans(next)));
                  setCheckoutError(null);
                  void loadBillingForCountry(next);
                }}
                className="bg-transparent text-xs text-[#f6f4ef] outline-none"
              >
                {selectableCountries.map((c) => (
                  <option
                    key={c.code}
                    value={c.code}
                    className="bg-[#141418] text-[#f6f4ef]"
                  >
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#141418] px-4 py-1.5 text-xs text-[#d6d3de]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#e5c99b]" />
              {checkoutStatus?.mode === "test"
                ? `Razorpay Test Mode · ${currency} (${pppTier} PPP)`
                : checkoutStatus?.mode === "live"
                ? countryCode === "IN"
                  ? "Razorpay Secure · UPI, Cards & NetBanking"
                  : `Razorpay International · ${currency} Cards & Apple Pay`
                : `Razorpay · ${regionLabel} (${currency})`}
            </div>
          </div>
        </div>

        {checkoutStatus?.mode === "unconfigured" ? (
          <div className="mx-auto mt-6 flex max-w-2xl items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-[#e5c99b]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Add free Razorpay Test Mode keys (
              <code className="font-mono">RAZORPAY_KEY_ID</code> &{" "}
              <code className="font-mono">RAZORPAY_KEY_SECRET</code> from{" "}
              <strong>Razorpay Dashboard → Test Mode → API Keys</strong>, no
              KYC needed) into <code className="font-mono">.env</code> and
              restart the server to enable Razorpay checkout.
            </span>
          </div>
        ) : null}

        {checkoutError ? (
          <div
            role="alert"
            className="mx-auto mt-8 flex max-w-xl items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{checkoutError}</span>
          </div>
        ) : null}

        {verifiedSuccess ? (
          <div
            role="status"
            className="mx-auto mt-8 flex max-w-xl items-start gap-2.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4 text-xs text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>{verifiedSuccess}</span>
          </div>
        ) : null}

        {/* Primary Credit Packs: Free (₹0) -> Starter (₹49) -> Primary Premium (₹99) */}
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {plans
            .filter((tier) => tier.id !== "era_plus")
            .map((tier) => (
              <div
                key={tier.id}
                className={`flex flex-col justify-between rounded-[28px] border p-7 transition ${
                  tier.highlighted
                    ? "border-[#e5c99b]/70 bg-gradient-to-b from-[#231f17] to-[#131317] shadow-[0_24px_70px_rgba(229,201,155,0.14)] md:-translate-y-2"
                    : "border-white/10 bg-[#141418]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-editorial text-3xl">{tier.name}</h2>
                    {tier.badge ? (
                      <span className="rounded-full bg-[#e5c99b] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0b0b0d]">
                        {tier.badge}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-editorial text-5xl">
                      {tier.priceDisplay}
                    </span>
                    <span className="text-xs text-[#9c9aa6]">{tier.cadence}</span>
                  </div>
                  <p className="mt-2 font-mono text-xs text-[#e5c99b]">
                    {tier.credits} credit{tier.credits === 1 ? "" : "s"}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-[#9c9aa6]">
                    {tier.tagline}
                  </p>

                  <ul className="mt-6 space-y-3 border-t border-white/10 pt-5 text-xs text-[#d6d3de]">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e5c99b]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={busyTier === tier.id}
                  onClick={() => handleSelectPlan(tier.id)}
                  className={`mt-8 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-3 text-xs font-semibold transition disabled:opacity-50 ${
                    tier.highlighted
                      ? "bg-[#e5c99b] text-[#0b0b0d] hover:bg-[#edd7b2]"
                      : "border border-white/15 bg-white/5 text-[#f6f4ef] hover:bg-white/10"
                  }`}
                >
                  {busyTier === tier.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {tier.ctaLabel}
                </button>
              </div>
            ))}
        </div>

        {/* Understated Monthly Option (Deferred push until repeat usage is proven) */}
        {(() => {
          const plusTier = plans.find((t) => t.id === "era_plus");
          if (!plusTier) return null;
          return (
            <div className="mt-6 flex flex-col justify-between gap-5 rounded-[26px] border border-white/10 bg-[#121216] p-6 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9c9aa6]">
                    Optional Monthly Pass
                  </span>
                  <span className="rounded-full border border-white/12 px-2.5 py-0.5 font-mono text-[10px] text-[#e5c99b]">
                    {plusTier.credits} credits / month
                  </span>
                </div>
                <h2 className="font-editorial text-3xl text-[#f6f4ef]">
                  {plusTier.name} — {plusTier.priceDisplay}
                  <span className="text-base text-[#9c9aa6]">
                    {plusTier.cadence}
                  </span>
                </h2>
                <p className="max-w-xl text-xs leading-relaxed text-[#9c9aa6]">
                  {plusTier.tagline} Includes exclusive styles like 2099 Chrome
                  Icon &amp; Fantasy Hero.
                </p>
              </div>
              <button
                type="button"
                disabled={busyTier === plusTier.id}
                onClick={() => handleSelectPlan(plusTier.id)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-[#f6f4ef] transition hover:border-[#e5c99b]/45 hover:bg-white/10 disabled:opacity-50"
              >
                {busyTier === plusTier.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[#e5c99b]" />
                )}
                {plusTier.ctaLabel}
              </button>
            </div>
          );
        })()}

        <section className="mt-16 rounded-[30px] bg-[#f5f3ee] p-6 text-[#111115] sm:p-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <SectionEyebrow light>Plan Breakdown</SectionEyebrow>
              <h2 className="mt-3 font-editorial text-3xl sm:text-5xl">
                Compare every tier side by side.
              </h2>
            </div>
            <Link
              href="/create"
              className="inline-flex items-center gap-2 self-start rounded-full bg-[#111115] px-5 py-2.5 text-xs font-semibold text-[#f5f3ee]"
            >
              Try Free First
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-black/15 font-mono text-[11px] uppercase tracking-wider text-[#5b5963]">
                  <th className="py-3 pr-4">Feature</th>
                  <th className="px-4 py-3">
                    Free ({plans[0]?.priceDisplay ?? "₹0"})
                  </th>
                  <th className="px-4 py-3">
                    Starter ({plans[1]?.priceDisplay ?? "₹49"})
                  </th>
                  <th className="px-4 py-3">
                    Premium ({plans[2]?.priceDisplay ?? "₹99"})
                  </th>
                  <th className="pl-4 py-3">
                    ERA Plus ({plans[3]?.priceDisplay ?? "₹199"}/mo)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-4 pr-4 font-medium text-[#111115]">
                      {row.feature}
                    </td>
                    <td className="px-4 py-4 text-[#5b5963]">{row.free}</td>
                    <td className="px-4 py-4 text-[#5b5963]">{row.starter}</td>
                    <td className="px-4 py-4 font-semibold text-[#111115]">
                      {row.premium}
                    </td>
                    <td className="pl-4 py-4 font-semibold text-[#111115]">
                      {row.plus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

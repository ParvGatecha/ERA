"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Globe } from "lucide-react";
import { getConfigurablePlans, type PlanDefinition } from "@/lib/billing/plans";
import {
  inferCountryFromTimezone,
  SELECTABLE_COUNTRIES,
} from "@/lib/billing/regions";
import { FadeUp, SectionEyebrow } from "@/components/ui/MotionPrimitives";

export function LandingPricingSection() {
  const [countryCode, setCountryCode] = useState<string>("IN");
  const [plans, setPlans] = useState<PlanDefinition[]>(() =>
    Object.values(getConfigurablePlans("IN"))
  );
  const [regionLabel, setRegionLabel] = useState("India");
  const [currency, setCurrency] = useState("INR");

  const loadForCountry = async (code?: string) => {
    const query = code ? `?country=${encodeURIComponent(code)}` : "";
    try {
      const res = await fetch(`/api/billing/plans${query}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        countryCode?: string;
        regionLabel?: string;
        currency?: string;
        plans?: PlanDefinition[];
      };
      if (data.plans) setPlans(data.plans);
      if (data.countryCode) setCountryCode(data.countryCode);
      if (data.regionLabel) setRegionLabel(data.regionLabel);
      if (data.currency) setCurrency(data.currency);
    } catch {
      // Keep client fallback pricing.
    }
  };

  useEffect(() => {
    let cancelled = false;
    const hasCookie = /(?:^|;\s*)era_country=([A-Za-z]{2})\b/.test(
      document.cookie
    );
    const guessed = hasCookie
      ? undefined
      : inferCountryFromTimezone(
          Intl.DateTimeFormat().resolvedOptions().timeZone
        );
    const query = guessed ? `?country=${encodeURIComponent(guessed)}` : "";

    fetch(`/api/billing/plans${query}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            countryCode?: string;
            regionLabel?: string;
            currency?: string;
            plans?: PlanDefinition[];
          } | null
        ) => {
          if (cancelled || !data) return;
          if (data.plans) setPlans(data.plans);
          if (data.countryCode) setCountryCode(data.countryCode);
          if (data.regionLabel) setRegionLabel(data.regionLabel);
          if (data.currency) setCurrency(data.currency);
        }
      )
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCountryChange = (nextCode: string) => {
    document.cookie = `era_country=${nextCode}; path=/; max-age=2592000; samesite=lax`;
    setCountryCode(nextCode);
    setPlans(Object.values(getConfigurablePlans(nextCode)));
    void loadForCountry(nextCode);
  };

  const creditPackTiers = plans.filter((tier) => tier.id !== "era_plus");
  const passTier = plans.find((tier) => tier.id === "era_plus");

  return (
    <section className="bg-[#0b0b0d] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <FadeUp>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <SectionEyebrow>Simple Pay-As-You-Go Pricing</SectionEyebrow>
              <h2 className="mt-4 font-editorial text-4xl sm:text-6xl">
                Start free,{" "}
                <span className="italic text-[#e5c99b]">top up only when hooked.</span>
              </h2>
            </div>
            <div className="flex flex-col items-start gap-2.5 md:items-end">
              <p className="max-w-sm text-xs leading-relaxed text-[#9c9aa6] md:text-right sm:text-sm">
                Regional pricing for{" "}
                <span className="text-[#f6f4ef]">{regionLabel}</span> ({currency}
                ). No forced subscription—keep your first transformation free.
              </p>
              <label className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#141418] px-3 py-1.5 text-xs text-[#d6d3de]">
                <Globe className="h-3.5 w-3.5 text-[#e5c99b]" />
                <select
                  aria-label="Select pricing region"
                  value={countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="bg-transparent text-xs text-[#f6f4ef] outline-none"
                >
                  {SELECTABLE_COUNTRIES.map((c) => (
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
            </div>
          </div>
        </FadeUp>

        {/* Primary 3 Pay-As-You-Go Tiers (Free -> Starter -> Premium hero pack) */}
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {creditPackTiers.map((tier) => (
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
                  <h3 className="font-editorial text-3xl text-[#f6f4ef]">
                    {tier.name}
                  </h3>
                  {tier.badge ? (
                    <span className="rounded-full bg-[#e5c99b] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0b0b0d]">
                      {tier.badge}
                    </span>
                  ) : null}
                </div>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-editorial text-5xl text-[#f6f4ef]">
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

                <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-[#d6d3de]">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e5c99b]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={
                  tier.id === "free"
                    ? "/create"
                    : `/pricing?country=${encodeURIComponent(countryCode)}`
                }
                className={`mt-7 inline-flex items-center justify-center rounded-full px-4 py-3 text-xs font-semibold transition ${
                  tier.highlighted
                    ? "bg-[#e5c99b] text-[#0b0b0d] hover:bg-[#edd7b2]"
                    : "border border-white/15 bg-white/5 text-[#f6f4ef] hover:bg-white/10"
                }`}
              >
                {tier.ctaLabel}
              </Link>
            </div>
          ))}
        </div>

        {/* Optional Repeat-Usage Monthly Pass (subtle secondary option) */}
        {passTier ? (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-[24px] border border-white/10 bg-[#121216] p-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9c9aa6]">
                Optional Repeat Creator Pass · {passTier.priceDisplay}
                {passTier.cadence}
              </span>
              <p className="mt-1 font-editorial text-2xl text-[#f6f4ef]">
                {passTier.name} — {passTier.credits} monthly credits
              </p>
              <p className="mt-0.5 text-xs text-[#9c9aa6]">
                {passTier.tagline}
              </p>
            </div>
            <Link
              href={`/pricing?country=${encodeURIComponent(countryCode)}`}
              className="shrink-0 rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-[#d6d3de] transition hover:border-[#e5c99b]/50 hover:text-[#f6f4ef]"
            >
              View Pass Details →
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}

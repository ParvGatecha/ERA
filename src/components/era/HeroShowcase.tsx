"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { HERO_PERSONA } from "@/data/eras";

export function HeroShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeVariant = HERO_PERSONA.variants[activeIdx];

  return (
    <div className="relative">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* Source Portrait Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative flex flex-col overflow-hidden rounded-[28px] border border-white/12 bg-[#141418] p-3 lg:col-span-5"
        >
          <div className="relative aspect-[3/4] w-full flex-1 overflow-hidden rounded-[20px] lg:aspect-auto lg:min-h-[460px]">
            <Image
              src={HERO_PERSONA.originalImage}
              alt="Original natural portrait"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/15" />
            <div className="absolute top-3.5 left-3.5 rounded-full border border-white/20 bg-black/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#f6f4ef] backdrop-blur-md">
              Original Photo → 4 Versions
            </div>
            <div className="absolute inset-x-4 bottom-4">
              <p className="font-editorial text-3xl text-[#f6f4ef]">
                {HERO_PERSONA.subjectName}
              </p>
              <p className="mt-1 text-xs text-[#d6d3de]">
                {HERO_PERSONA.caption}
              </p>
            </div>
          </div>
        </motion.div>

        {/* 4 Transformed ERAs in a balanced 2x2 grid */}
        <div className="grid grid-cols-2 gap-3.5 lg:col-span-7 lg:gap-4">
          {HERO_PERSONA.variants.map((variant, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <motion.div
                key={variant.styleId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 * (idx + 1) }}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIdx(idx);
                  }
                }}
                className={`group relative cursor-pointer overflow-hidden rounded-[24px] border p-2 transition-all duration-300 ${
                  isSelected
                    ? "border-[#e5c99b]/70 bg-[#1a1a20] shadow-[0_20px_50px_rgba(229,201,155,0.14)]"
                    : "border-white/10 bg-[#131317] hover:border-white/25"
                }`}
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-[18px]">
                  <Image
                    src={variant.image}
                    alt={`${variant.label} transformation`}
                    fill
                    priority
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 28vw"
                    className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/90 backdrop-blur-md">
                    0{idx + 1}
                  </span>
                  <div className="absolute inset-x-3 bottom-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#e5c99b]">
                      {variant.sublabel}
                    </p>
                    <p className="mt-0.5 font-editorial text-xl leading-tight text-[#f6f4ef] sm:text-2xl">
                      {variant.label}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Active Aesthetic Spotlight Bar */}
      <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-white/10 bg-[#141418]/90 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-center gap-3 text-sm">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e5c99b]/15 text-[#e5c99b]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="text-[#c9c6d1]">
            Previewing{" "}
            <strong className="font-medium text-[#f6f4ef]">
              {activeVariant.label}
            </strong>{" "}
            <span className="hidden text-[#7b7885] sm:inline">
              — {activeVariant.sublabel}
            </span>
          </span>
        </div>
        <Link
          href={`/create?style=${activeVariant.styleId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#e5c99b] hover:underline"
        >
          Create yours: {activeVariant.label}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

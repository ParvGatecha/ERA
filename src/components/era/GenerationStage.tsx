"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const PHASES = [
  "Reading facial lighting & geometry",
  "Composing wardrobe & atmosphere",
  "Developing final editorial frame",
];

interface GenerationStageProps {
  originalPreviewUrl: string | null;
  styleName: string;
  aspectRatio: string;
  finish: string;
}

export function GenerationStage({
  originalPreviewUrl,
  styleName,
  aspectRatio,
  finish,
}: GenerationStageProps) {
  const [phaseIdx, setPhaseIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % PHASES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="grid items-center gap-6 rounded-[26px] border border-[#e5c99b]/30 bg-[#0b0b0d] p-5 sm:p-7 md:grid-cols-12">
      {/* Darkroom Reference Frame */}
      <div className="relative aspect-[3/4] overflow-hidden rounded-[20px] border border-white/10 bg-[#141418] md:col-span-5">
        {originalPreviewUrl ? (
          <img
            src={originalPreviewUrl}
            alt="Source photograph developing"
            className="h-full w-full object-cover opacity-75 grayscale-[25%]"
          />
        ) : null}

        {/* Subtle scanning light veil */}
        <motion.div
          initial={{ y: "-100%" }}
          animate={{ y: "200%" }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-x-0 h-1/2 bg-gradient-to-b from-transparent via-[#e5c99b]/25 to-transparent"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#e5c99b] backdrop-blur-md">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e5c99b]" />
          Developing
        </div>
      </div>

      {/* Phase Progress Readout */}
      <div className="space-y-5 md:col-span-7">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#e5c99b]/30 bg-[#e5c99b]/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#e5c99b]">
          <Sparkles className="h-3.5 w-3.5" />
          Entering {styleName}
        </div>

        <h3 className="font-editorial text-3xl leading-tight text-[#f6f4ef] sm:text-4xl">
          Crafting your transformation&hellip;
        </h3>

        <p className="text-sm text-[#9c9aa6]">
          Keeping your recognisable facial structure anchored while staging{" "}
          <span className="text-[#f6f4ef]">{aspectRatio}</span> ·{" "}
          <span className="text-[#f6f4ef]">{finish}</span>.
        </p>

        <div className="space-y-2.5 pt-1">
          {PHASES.map((label, idx) => {
            const active = idx === phaseIdx;
            const passed = idx < phaseIdx;
            return (
              <div
                key={label}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 text-xs transition-colors ${
                  active
                    ? "border-[#e5c99b]/50 bg-[#171512] text-[#f6f4ef]"
                    : passed
                    ? "border-white/10 bg-[#121216] text-[#d6d3de]"
                    : "border-white/5 bg-[#0e0e12] text-[#6d6a76]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    active
                      ? "animate-pulse bg-[#e5c99b]"
                      : passed
                      ? "bg-emerald-400"
                      : "bg-white/20"
                  }`}
                />
                <span className="font-mono text-[11px]">0{idx + 1}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

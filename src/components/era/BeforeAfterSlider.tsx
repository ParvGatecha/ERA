"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  title: string;
  note: string;
}

function shouldSkipOptimizer(src: string): boolean {
  return !src.startsWith("/");
}

export function BeforeAfterSlider({
  beforeImage,
  afterImage,
  beforeLabel = "Original",
  afterLabel = "Transformed",
  title,
  note,
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(56);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(94, Math.max(6, raw)));
  };

  return (
    <div className="group rounded-[28px] border border-white/10 bg-[#141418] p-3.5 sm:p-4">
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label={`Compare original and ${afterLabel} portrait`}
        aria-valuemin={6}
        aria-valuemax={94}
        aria-valuenow={Math.round(position)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setPosition((p) => Math.max(6, p - 5));
          if (e.key === "ArrowRight") setPosition((p) => Math.min(94, p + 5));
        }}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        className="relative aspect-[3/4] w-full cursor-ew-resize select-none overflow-hidden rounded-[22px] bg-[#0b0b0d] touch-none"
      >
        <Image
          src={afterImage}
          alt={afterLabel}
          fill
          unoptimized={shouldSkipOptimizer(afterImage)}
          loading="lazy"
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
          draggable={false}
        />

        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <Image
            src={beforeImage}
            alt={beforeLabel}
            fill
            unoptimized={shouldSkipOptimizer(beforeImage)}
            loading="lazy"
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            draggable={false}
          />
        </div>

        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-white/85 shadow-[0_0_16px_rgba(255,255,255,0.65)]"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-[#0b0b0d]/85 text-white shadow-xl backdrop-blur-md">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        <span className="pointer-events-none absolute top-3.5 left-3.5 rounded-full bg-black/60 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white/90 backdrop-blur-md">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute top-3.5 right-3.5 rounded-full bg-[#e5c99b]/90 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#0b0b0d]">
          {afterLabel}
        </span>
      </div>

      <div className="px-1.5 pt-4 pb-1">
        <h3 className="font-editorial text-2xl text-[#f6f4ef]">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#9c9aa6]">{note}</p>
      </div>
    </div>
  );
}

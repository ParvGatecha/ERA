"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { TransformationStyle } from "@/data/eras";

interface StyleCardProps {
  style: TransformationStyle;
  onInspect?: (style: TransformationStyle) => void;
  compact?: boolean;
}

export function StyleCard({ style, onInspect, compact = false }: StyleCardProps) {
  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#141418] transition-colors hover:border-[#e5c99b]/35"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#1a1a21]">
        <Image
          src={style.image}
          alt={style.name}
          fill
          loading="lazy"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${style.accentGradient}`}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0d] via-transparent to-black/20" />

        <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
          <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#f6f4ef] backdrop-blur-md">
            {style.category}
          </span>
          {(style.slug === "futuristic" || style.slug === "fantasy") ? (
            <span className="rounded-full bg-[#e5c99b] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0b0b0d]">
              ERA Plus
            </span>
          ) : style.trending ? (
            <span className="rounded-full border border-[#e5c99b]/50 bg-black/65 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e5c99b] backdrop-blur-md">
              Trending
            </span>
          ) : null}
        </div>

        <div className="absolute inset-x-4 bottom-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
            {style.tagline}
          </p>
          <h3 className="mt-1 font-editorial text-3xl leading-none text-[#f6f4ef]">
            {style.name}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        {!compact ? (
          <div>
            <p className="text-sm leading-relaxed text-[#d6d3de]">
              {style.description}
            </p>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-[#7b7885]">
              {style.editorialNote}
            </p>
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-[#9c9aa6]">
            {style.editorialNote}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/8 pt-3.5">
          {onInspect ? (
            <button
              type="button"
              onClick={() => onInspect(style)}
              className="text-xs font-medium text-[#d6d3de] underline-offset-4 hover:text-[#e5c99b] hover:underline"
            >
              Preview details
            </button>
          ) : (
            <span className="font-mono text-[11px] text-[#7b7885]">
              {style.creditCost} {style.creditCost === 1 ? "credit" : "credits"}
            </span>
          )}

          <Link
            href={`/create?style=${style.slug}`}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#f6f4ef] transition hover:bg-[#e5c99b] hover:text-[#0b0b0d] active:scale-[0.97]"
          >
            Create yours
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

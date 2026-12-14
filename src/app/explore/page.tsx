"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Search, Sparkles, X } from "lucide-react";
import {
  TRANSFORMATIONS,
  type TransformationCategory,
  type TransformationStyle,
} from "@/data/eras";
import { StyleCard } from "@/components/era/StyleCard";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

const CATEGORIES: Array<TransformationCategory | "Trending"> = [
  "All",
  "Trending",
  "Cinema",
  "Editorial",
  "Nostalgia",
  "Sci-Fi",
  "Fantasy",
];

function ExplorerContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") as
    | TransformationCategory
    | "Trending"
    | null;
  const [selectedCategory, setSelectedCategory] = useState<
    TransformationCategory | "Trending"
  >(
    initialCategory && CATEGORIES.includes(initialCategory)
      ? initialCategory
      : "All"
  );
  const [query, setQuery] = useState("");
  const [inspectedStyle, setInspectedStyle] =
    useState<TransformationStyle | null>(null);

  const filtered = useMemo(() => {
    return TRANSFORMATIONS.filter((item) => {
      const matchesCat =
        selectedCategory === "All" ||
        (selectedCategory === "Trending"
          ? Boolean(item.trending)
          : item.category === selectedCategory);
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.moodTags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, query]);

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <SectionEyebrow>Transformation Explorer</SectionEyebrow>
            <h1 className="mt-4 font-editorial text-5xl leading-none sm:text-7xl">
              {TRANSFORMATIONS.length} visual universes.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#9c9aa6] sm:text-base">
              Browse every ERA aesthetic—from rain-drenched cinema stills to
              dream-world prism portraits. Click any look to inspect lighting
              notes or launch directly in Create.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#7b7885]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search styles or moods..."
              aria-label="Search transformations"
              className="w-full rounded-full border border-white/12 bg-[#141418] py-2.5 pr-4 pl-10 text-sm text-[#f6f4ef] placeholder-[#7b7885] outline-none transition focus:border-[#e5c99b]/60"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-[#f6f4ef] text-[#0b0b0d]"
                    : "border border-white/10 bg-[#141418] text-[#c9c6d1] hover:border-white/25 hover:text-[#f6f4ef]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        {filtered.length === 0 ? (
          <div className="mt-14 rounded-[28px] border border-white/10 bg-[#141418] p-12 text-center">
            <p className="font-editorial text-3xl text-[#f6f4ef]">
              No matching ERAs found
            </p>
            <p className="mt-2 text-sm text-[#9c9aa6]">
              Try clearing your search or switching back to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCategory("All");
              }}
              className="mt-5 rounded-full bg-[#e5c99b] px-5 py-2 text-xs font-semibold text-[#0b0b0d]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((style) => (
              <StyleCard
                key={style.id}
                style={style}
                onInspect={(s) => setInspectedStyle(s)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Preview Modal */}
      <AnimatePresence>
        {inspectedStyle ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectedStyle(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="relative grid w-full max-w-3xl overflow-hidden rounded-[30px] border border-white/15 bg-[#141418] md:grid-cols-2"
            >
              <button
                type="button"
                onClick={() => setInspectedStyle(null)}
                aria-label="Close preview modal"
                className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative aspect-[3/4] w-full bg-[#0b0b0d]">
                <Image
                  src={inspectedStyle.image}
                  alt={inspectedStyle.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 384px"
                  className="object-cover"
                />
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#e5c99b]">
                    {inspectedStyle.category} · {inspectedStyle.creditCost}{" "}
                    {inspectedStyle.creditCost === 1 ? "credit" : "credits"}
                  </span>
                  <h2 className="mt-2 font-editorial text-4xl text-[#f6f4ef]">
                    {inspectedStyle.name}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-[#d6d3de]">
                    {inspectedStyle.tagline}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-[#9c9aa6]">
                    {inspectedStyle.description}
                  </p>

                  <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#9c9aa6]">
                      Lighting &amp; Lens Direction
                    </p>
                    <p className="mt-1.5 text-xs text-[#f6f4ef]">
                      {inspectedStyle.lighting}
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-[#e5c99b]">
                      {inspectedStyle.editorialNote}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {inspectedStyle.moodTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#d6d3de]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <Link
                  href={`/create?style=${inspectedStyle.slug}`}
                  className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3 text-sm font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2]"
                >
                  <Sparkles className="h-4 w-4" />
                  Create with {inspectedStyle.name}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b0b0d] pt-36 text-center text-sm text-[#9c9aa6]">
          Loading Transformation Explorer...
        </div>
      }
    >
      <ExplorerContent />
    </Suspense>
  );
}

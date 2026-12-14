import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Flame,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  EXAMPLE_COMPARISONS,
  SAMPLE_RESULTS,
  TRANSFORMATIONS,
} from "@/data/eras";
import { HeroShowcase } from "@/components/era/HeroShowcase";
import { BeforeAfterSlider } from "@/components/era/BeforeAfterSlider";
import { LandingPricingSection } from "@/components/era/LandingPricingSection";
import { StyleCard } from "@/components/era/StyleCard";
import { FaqAccordion } from "@/components/era/FaqAccordion";
import { FadeUp, SectionEyebrow } from "@/components/ui/MotionPrimitives";

export default function HomePage() {
  const trendingStyles = TRANSFORMATIONS.filter((t) => t.trending).slice(0, 4);
  const quickPickStyles = TRANSFORMATIONS.slice(0, 4);
  const showcaseCreations = SAMPLE_RESULTS.slice(2, 8);

  return (
    <div className="bg-[#0b0b0d] text-[#f6f4ef]">
      {/* 1. HERO + 2. ORIGINAL PHOTO -> 4 TRANSFORMATIONS */}
      <section className="relative overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-24">
        <div className="pointer-events-none absolute inset-0 subtle-grid opacity-60" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[340px] w-[620px] -translate-x-1/2 rounded-full bg-[#e5c99b]/10 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <SectionEyebrow>Create yours. Challenge your friends.</SectionEyebrow>
            <h1 className="mt-6 font-editorial text-5xl leading-[0.96] tracking-tight text-[#f6f4ef] sm:text-7xl lg:text-[86px]">
              Meet every version of{" "}
              <span className="italic text-[#e5c99b]">yourself.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#b7b4c0] sm:text-lg">
              Upload one everyday selfie and see yourself as a{" "}
              <span className="text-[#f6f4ef]">Bollywood Hero</span>, on a{" "}
              <span className="text-[#f6f4ef]">Vogue Cover</span>, or in your{" "}
              <span className="text-[#f6f4ef]">90s Era</span>.
            </p>
            <p className="mt-2 font-mono text-xs tracking-wide text-[#7b7885]">
              First transformation is free · Ready in seconds · Share straight
              to Instagram Stories
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Link
                href="/create"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-7 py-3.5 text-sm font-semibold text-[#0b0b0d] shadow-[0_12px_36px_rgba(229,201,155,0.24)] transition hover:bg-[#edd7b2] active:scale-[0.98] sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                Discover Your ERA
              </Link>
              <Link
                href="/explore"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-7 py-3.5 text-sm font-medium text-[#f6f4ef] transition hover:border-white/35 hover:bg-white/[0.08] sm:w-auto"
              >
                Explore Transformations
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* 2. Original Photo -> 4 Transformations */}
          <div className="mt-14 sm:mt-16">
            <HeroShowcase />
          </div>
        </div>
      </section>

      {/* 3. TRY YOUR FIRST TRANSFORMATION (Transformations before explanations) */}
      <section className="border-t border-white/8 bg-[#101014] py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FadeUp>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <SectionEyebrow>Try Your First Transformation</SectionEyebrow>
                <h2 className="mt-4 font-editorial text-4xl sm:text-6xl">
                  See the shift{" "}
                  <span className="italic text-[#e5c99b]">in one swipe.</span>
                </h2>
              </div>
              <div className="flex flex-col items-start gap-3 md:items-end">
                <p className="max-w-md text-sm leading-relaxed text-[#9c9aa6] md:text-right">
                  Drag across any example to see how one normal selfie keeps your
                  real face while changing the entire world around you.
                </p>
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-full bg-[#e5c99b] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Try Your First Transformation Free
                </Link>
              </div>
            </div>
          </FadeUp>

          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {EXAMPLE_COMPARISONS.map((pair) => (
              <BeforeAfterSlider
                key={pair.id}
                beforeImage={pair.beforeImage}
                afterImage={pair.afterImage}
                afterLabel={pair.styleName}
                title={pair.title}
                note={pair.note}
              />
            ))}
          </div>

          {/* Instant 1-Click Style Launch Strip */}
          <div className="mt-10 flex flex-col justify-between gap-4 rounded-[26px] border border-[#e5c99b]/30 bg-[#141418] p-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
                Ready in 1 Upload · ₹0 First Try
              </p>
              <p className="mt-1 font-editorial text-2xl text-[#f6f4ef]">
                Pick a vibe to start right now:
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {quickPickStyles.map((style) => (
                <Link
                  key={style.id}
                  href={`/create?style=${style.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#f6f4ef] transition hover:border-[#e5c99b]/60 hover:bg-[#e5c99b] hover:text-[#0b0b0d]"
                >
                  {style.name}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. TRENDING TRANSFORMATIONS (Highlight top 4 styles, not all 10 equally) */}
      <section className="border-t border-white/8 bg-[#0b0b0d] py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FadeUp>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <SectionEyebrow>Trending Transformations</SectionEyebrow>
                <h2 className="mt-4 font-editorial text-4xl sm:text-6xl">
                  Four vibes everyone is{" "}
                  <span className="italic text-[#e5c99b]">trying first.</span>
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#9c9aa6] sm:text-base">
                  Start with our standout moods for Instagram Stories and friend
                  challenges—or open the full 10-style gallery anytime.
                </p>
              </div>
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-[#f6f4ef] transition hover:border-[#e5c99b]/60 hover:text-[#e5c99b]"
              >
                Explore All {TRANSFORMATIONS.length} Styles
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </FadeUp>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {trendingStyles.map((style) => (
              <StyleCard key={style.id} style={style} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. HOW ERA WORKS (Light Editorial Band + Shareability Loop) */}
      <section
        id="how-it-works"
        className="bg-[#f5f3ee] py-20 text-[#111115] sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FadeUp>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <SectionEyebrow light>How ERA Works</SectionEyebrow>
                <h2 className="mt-4 font-editorial text-4xl leading-tight sm:text-6xl">
                  Create yours. Challenge your friends.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[#5b5963]">
                No studio, no prompts to write, no learning curve. Upload one
                photo and start a transformation chain with your group.
              </p>
            </div>
          </FadeUp>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Camera,
                title: "Upload one selfie",
                body: "Pick any clear photo from your camera roll. Your original image stays private—never exposed to friends.",
              },
              {
                step: "02",
                icon: Flame,
                title: "Pick a vibe you love",
                body: "Choose Bollywood Hero, Vogue Cover, 90s Celebrity, Anime Version of You, or any of our 10 looks.",
              },
              {
                step: "03",
                icon: Share2,
                title: "Post & challenge friends",
                body: "Share straight to Instagram Stories or WhatsApp. Friends tap Create Yours to generate the same look and earn you +2 referral credits.",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <FadeUp key={item.step} delay={idx * 0.08}>
                  <div className="flex h-full flex-col justify-between rounded-[28px] border border-black/10 bg-[#ebe6dd]/70 p-7 transition hover:bg-white">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs tracking-[0.2em] text-[#5b5963]">
                          STEP {item.step}
                        </span>
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111115] text-[#f5f3ee]">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <h3 className="mt-8 font-editorial text-3xl text-[#111115]">
                        {item.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-[#5b5963]">
                        {item.body}
                      </p>
                    </div>
                  </div>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. USER-GENERATED STYLE SHOWCASE */}
      <section className="bg-[#0b0b0d] py-20 text-[#f6f4ef] sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FadeUp>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <SectionEyebrow>Made For Stories &amp; Challenges</SectionEyebrow>
                <h2 className="mt-4 font-editorial text-4xl sm:text-6xl">
                  See a vibe? Make it yours.
                </h2>
              </div>
              <Link
                href="/create"
                className="inline-flex items-center gap-2 self-start rounded-full bg-[#e5c99b] px-5 py-2.5 text-sm font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2] active:scale-[0.98]"
              >
                Create Yours Free
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </FadeUp>

          <div className="mt-12 columns-2 gap-4 space-y-4 sm:columns-3">
            {showcaseCreations.map((item, idx) => (
              <figure
                key={item.id}
                className="break-inside-avoid overflow-hidden rounded-[24px] border border-white/10 bg-[#141418] p-2.5 transition hover:border-[#e5c99b]/35"
              >
                <div
                  className={`relative overflow-hidden rounded-[18px] ${
                    idx % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/5]"
                  }`}
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    loading="lazy"
                    sizes="(max-width: 640px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <span className="absolute right-3 bottom-3 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-[#e5c99b] backdrop-blur-md">
                    ERA
                  </span>
                </div>
                <figcaption className="flex items-center justify-between gap-2 px-2 pt-3 pb-1">
                  <div>
                    <p className="font-editorial text-xl leading-none text-[#f6f4ef]">
                      {item.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#9c9aa6]">
                      {item.styleName}
                    </p>
                  </div>
                  <Link
                    href={`/create?style=${item.styleId}`}
                    className="shrink-0 rounded-full border border-[#e5c99b]/40 px-3 py-1 text-[11px] font-semibold text-[#e5c99b] transition hover:bg-[#e5c99b] hover:text-[#0b0b0d]"
                  >
                    Create yours
                  </Link>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PRICING SECTION */}
      <LandingPricingSection />

      {/* 8. PRIVACY & FAQ SECTION (Light Editorial Band) */}
      <section
        id="faq"
        className="bg-[#f5f3ee] py-20 text-[#111115] sm:py-28"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center">
            <SectionEyebrow light>Privacy &amp; Questions</SectionEyebrow>
            <h2 className="mt-4 font-editorial text-4xl sm:text-6xl">
              Your face stays yours. Always.
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: Lock,
                title: "Selfies stay private",
                copy: "Public share pages & Instagram Story links only ever show your final ERA image.",
              },
              {
                icon: ShieldCheck,
                title: "No AI model training",
                copy: "We never use your uploaded photographs to train public AI models.",
              },
              {
                icon: Trash2,
                title: "One-click deletion",
                copy: "Delete original selfies or generated outputs permanently from your account anytime.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-black/10 bg-white/80 p-5"
                >
                  <Icon className="h-5 w-5 text-[#111115]" />
                  <h3 className="mt-3 font-editorial text-2xl text-[#111115]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5b5963]">
                    {item.copy}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10">
            <FaqAccordion />
          </div>
        </div>
      </section>
    </div>
  );
}

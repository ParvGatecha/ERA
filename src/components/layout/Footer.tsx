import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0b0b0d] text-[#f6f4ef]">
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-28 sm:px-6 md:py-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="font-editorial text-5xl tracking-tight">
              ERA
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9c9aa6]">
              Discover the versions of yourself you haven&apos;t met yet. Crafted
              for visual storytellers, aesthetic explorers, and modern portraits.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <Link
                href="/create"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#f6f4ef] px-4 py-2 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#e5c99b]"
              >
                Start Creating
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-[#f6f4ef] transition hover:border-white/35"
              >
                Explore 10 ERAs
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9c9aa6]">
                Product
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#d6d3de]">
                <li>
                  <Link href="/explore" className="hover:text-[#e5c99b]">
                    Transformation Explorer
                  </Link>
                </li>
                <li>
                  <Link href="/create" className="hover:text-[#e5c99b]">
                    Create Experience
                  </Link>
                </li>
                <li>
                  <Link href="/results" className="hover:text-[#e5c99b]">
                    Results Gallery
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" className="hover:text-[#e5c99b]">
                    Pricing Plans
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9c9aa6]">
                Studio
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#d6d3de]">
                <li>
                  <Link href="/dashboard" className="hover:text-[#e5c99b]">
                    User Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/#how-it-works" className="hover:text-[#e5c99b]">
                    How ERA Works
                  </Link>
                </li>
                <li>
                  <Link href="/#faq" className="hover:text-[#e5c99b]">
                    Privacy & FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9c9aa6]">
                Featured ERAs
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#d6d3de]">
                <li>
                  <Link
                    href="/create?style=cinematic"
                    className="hover:text-[#e5c99b]"
                  >
                    Cinematic
                  </Link>
                </li>
                <li>
                  <Link
                    href="/create?style=editorial-fashion"
                    className="hover:text-[#e5c99b]"
                  >
                    Editorial fashion
                  </Link>
                </li>
                <li>
                  <Link
                    href="/create?style=bollywood-protagonist"
                    className="hover:text-[#e5c99b]"
                  >
                    Bollywood protagonist
                  </Link>
                </li>
                <li>
                  <Link
                    href="/create?style=retro-90s"
                    className="hover:text-[#e5c99b]"
                  >
                    Retro 90s
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#7b7885] sm:flex-row sm:items-center">
          <p>© 2026 ERA Studio. Personal AI Aesthetics.</p>
          <p>One photo. Multiple universes.</p>
        </div>
      </div>
    </footer>
  );
}

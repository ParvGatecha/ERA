"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Menu,
  X,
  Compass,
  Plus,
  LayoutGrid,
  User,
  CreditCard,
  LogIn,
  LogOut,
} from "lucide-react";
import { useEra } from "@/context/EraContext";

const NAV_ITEMS = [
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/create", label: "Create", icon: Plus },
  { href: "/results", label: "Results", icon: LayoutGrid },
  { href: "/dashboard", label: "Dashboard", icon: User },
  { href: "/pricing", label: "Pricing", icon: CreditCard },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, credits, signOut } = useEra();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    setMobileOpen(false);
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full glass-dark px-4 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.45)] sm:px-6">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 text-[#f6f4ef]"
            onClick={() => setMobileOpen(false)}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#e5c99b] to-[#a78bfa]/80 text-[#0b0b0d] transition-transform duration-300 group-hover:scale-105">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="font-editorial text-2xl tracking-tight">ERA</span>
          </Link>

          <nav
            className="hidden items-center gap-0.5 md:flex lg:gap-1"
            aria-label="Primary"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors lg:px-4 ${
                    active
                      ? "text-[#0b0b0d]"
                      : "text-[#c9c6d1] hover:text-[#f6f4ef]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-full bg-[#f6f4ef]"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="hidden whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 font-mono text-xs text-[#e5c99b] transition hover:border-[#e5c99b]/40 hover:bg-white/10 lg:inline-flex"
                >
                  {credits} credits
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="hidden h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#d6d3de] transition hover:text-[#f6f4ef] lg:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="hidden whitespace-nowrap rounded-full border border-white/12 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-[#f6f4ef] transition hover:bg-white/10 lg:inline-flex"
              >
                Sign in
              </Link>
            )}
            <Link
              href="/create"
              className="whitespace-nowrap rounded-full bg-[#e5c99b] px-4 py-1.5 text-sm font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2]"
            >
              Discover Your ERA
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#f6f4ef] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-30 bg-black/75 backdrop-blur-sm md:hidden"
            />
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-x-4 top-20 z-40 rounded-3xl border border-white/15 bg-[#121217]/95 p-4 shadow-2xl backdrop-blur-2xl md:hidden"
            >
              <div className="flex flex-col gap-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition ${
                        active
                          ? "bg-[#f6f4ef] text-[#0b0b0d]"
                          : "text-[#f6f4ef] hover:bg-white/10"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </span>
                      {user && item.href === "/dashboard" ? (
                        <span className="font-mono text-xs opacity-80">
                          {credits} cr
                        </span>
                      ) : null}
                    </Link>
                  );
                })}

                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-rose-200 hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-[#e5c99b] hover:bg-white/10"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign in / Register
                  </Link>
                )}

                <Link
                  href="/create"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-[#e5c99b] px-4 py-3 text-sm font-semibold text-[#0b0b0d]"
                >
                  <Sparkles className="h-4 w-4" />
                  Discover Your ERA
                </Link>
              </div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>

      {/* Mobile Bottom Thumb Dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-4 bottom-3 z-30 flex items-center justify-around rounded-full border border-white/15 bg-[#121217]/90 px-2 py-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-xl md:hidden"
      >
        {[
          { href: "/explore", label: "Explore", icon: Compass },
          { href: "/create", label: "Create", icon: Plus, highlight: true },
          { href: "/results", label: "Results", icon: LayoutGrid },
          { href: "/dashboard", label: "Studio", icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-medium transition active:scale-95 ${
                item.highlight
                  ? "bg-[#e5c99b] text-[#0b0b0d]"
                  : active
                  ? "bg-white/12 text-[#f6f4ef]"
                  : "text-[#9c9aa6]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

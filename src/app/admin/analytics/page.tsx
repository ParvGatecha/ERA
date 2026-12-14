"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Crown,
  IndianRupee,
  Loader2,
  Share2,
  ShieldAlert,
  Users,
} from "lucide-react";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";

interface AdminAnalyticsResponse {
  summary: {
    totalUsers: number;
    eraPlusSubscribers: number;
    totalRevenueInr: number;
    completedOrders: number;
    activePublicShares: number;
    totalShareViews: number;
    totalReferrals: number;
    qualifiedReferrals: number;
  };
  eventCounts: Record<string, number>;
  recentEvents: Array<{
    id: string;
    event_name: string;
    user_id: string | null;
    properties: Record<string, unknown>;
    created_at: string;
  }>;
}

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/analytics", { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        const payload = (await res.json()) as AdminAnalyticsResponse & {
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(payload.error || "Admin analytics access denied.");
          return;
        }
        setData(payload);
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Unable to fetch analytics metrics.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0b0d] pt-24 text-sm text-[#9c9aa6]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading admin analytics...
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="min-h-screen bg-[#0b0b0d] pt-36 pb-24 text-[#f6f4ef]">
        <div className="mx-auto max-w-lg px-4 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#e5c99b]" />
          <h1 className="mt-4 font-editorial text-4xl">Admin Restricted</h1>
          <p className="mt-2 text-sm text-[#9c9aa6]">
            {errorMsg ||
              "Add your email to ADMIN_EMAILS in .env.local to view internal analytics."}
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-full bg-[#e5c99b] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionEyebrow>Internal Admin</SectionEyebrow>
        <h1 className="mt-4 font-editorial text-5xl sm:text-6xl">
          Growth &amp; Funnel Analytics
        </h1>
        <p className="mt-2 text-sm text-[#9c9aa6]">
          Live PostgreSQL funnel counters synced alongside PostHog event
          capture.
        </p>

        {/* Top KPI Cards */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[24px] border border-white/10 bg-[#141418] p-5">
            <div className="flex items-center justify-between text-xs text-[#9c9aa6]">
              <span>Total Users</span>
              <Users className="h-4 w-4 text-[#e5c99b]" />
            </div>
            <p className="mt-3 font-editorial text-4xl">
              {data.summary.totalUsers}
            </p>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-[#141418] p-5">
            <div className="flex items-center justify-between text-xs text-[#9c9aa6]">
              <span>Revenue (INR)</span>
              <IndianRupee className="h-4 w-4 text-emerald-300" />
            </div>
            <p className="mt-3 font-editorial text-4xl">
              ₹{data.summary.totalRevenueInr}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#9c9aa6]">
              {data.summary.completedOrders} completed orders
            </p>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-[#141418] p-5">
            <div className="flex items-center justify-between text-xs text-[#9c9aa6]">
              <span>ERA Plus Subscribers</span>
              <Crown className="h-4 w-4 text-[#e5c99b]" />
            </div>
            <p className="mt-3 font-editorial text-4xl">
              {data.summary.eraPlusSubscribers}
            </p>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-[#141418] p-5">
            <div className="flex items-center justify-between text-xs text-[#9c9aa6]">
              <span>Viral Shares &amp; Referrals</span>
              <Share2 className="h-4 w-4 text-[#a78bfa]" />
            </div>
            <p className="mt-3 font-editorial text-4xl">
              {data.summary.activePublicShares}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#9c9aa6]">
              {data.summary.totalShareViews} views ·{" "}
              {data.summary.qualifiedReferrals}/{data.summary.totalReferrals}{" "}
              qualified referrals
            </p>
          </div>
        </div>

        {/* Event Breakdown */}
        <section className="mt-10 rounded-[28px] border border-white/10 bg-[#141418] p-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#e5c99b]" />
            <h2 className="font-editorial text-3xl">Tracked Funnel Events</h2>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(data.eventCounts).map(([event, count]) => (
              <div
                key={event}
                className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4"
              >
                <p className="font-mono text-[11px] text-[#9c9aa6]">{event}</p>
                <p className="mt-2 font-editorial text-3xl text-[#f6f4ef]">
                  {count}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Event Stream */}
        <section className="mt-8 rounded-[28px] border border-white/10 bg-[#141418] p-6">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#e5c99b]" />
            <h2 className="font-editorial text-3xl">Recent Activity Stream</h2>
          </div>

          <div className="mt-4 divide-y divide-white/8 text-xs">
            {data.recentEvents.length === 0 ? (
              <p className="py-6 text-[#9c9aa6]">No events recorded yet.</p>
            ) : (
              data.recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-mono text-[#e5c99b]">
                      {ev.event_name}
                    </span>
                    <span className="ml-2 text-[#9c9aa6]">
                      {JSON.stringify(ev.properties)}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#7b7885]">
                    {new Date(ev.created_at).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

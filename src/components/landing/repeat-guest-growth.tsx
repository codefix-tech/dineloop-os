import Link from "next/link";
import {
  TrendingUp,
  Gift,
  MessageSquareHeart,
  Repeat,
  ArrowRight,
  Sparkles,
  QrCode,
} from "lucide-react";

const GROWTH_BARS = [
  { label: "Week 1 • First QR Scan & 10% Welcome", pct: 92, color: "from-orange-500 to-amber-400", stat: "92% opt-in" },
  { label: "Day 15 • Automated Reminder Nudge", pct: 68, color: "from-emerald-800 to-emerald-700", stat: "68% open" },
  { label: "Birthday • Auto 20% OFF WhatsApp", pct: 78, color: "from-slate-800 to-slate-700", stat: "78% redeemed" },
  { label: "Day 30 • Win-Back Comeback Coupon", pct: 46, color: "from-emerald-500 to-teal-400", stat: "46% return" },
];

const GROWTH_STATS = [
  { label: "Repeat Walk-Ins", value: "+42%", sub: "Within 45 days", icon: Repeat, color: "text-emerald-600 bg-emerald-50" },
  { label: "Campaign ROI", value: "3.2x", sub: "Avg coupon return", icon: TrendingUp, color: "text-emerald-800 bg-emerald-50" },
  { label: "Birthday Redemptions", value: "78%", sub: "Auto WhatsApp wish", icon: Gift, color: "text-rose-600 bg-rose-50" },
];

export function RepeatGuestGrowth() {
  return (
    <section id="growth" className="relative z-10 py-8 sm:py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/88 p-5 shadow-[0_24px_60px_-16px_rgba(79,70,229,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] sm:p-10">
          {/* Decorative radial glow (zero filter blur) */}
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(244,63,94,0.12) 0%, rgba(99,102,241,0.08) 50%, transparent 72%)",
            }}
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            {/* Left copy + KPIs */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                Repeat Guest Growth Engine
              </span>

              <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Turn First-Time Walk-Ins Into{" "}
                <span className="bg-gradient-to-r from-emerald-800 via-emerald-600 to-orange-500 bg-clip-text text-transparent">
                  Weekly Regulars
                </span>
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Every table QR scan captures your guest&apos;s WhatsApp number and birthday automatically—so DineLoop brings them back on slow weekdays without paying aggregator commissions.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
                {GROWTH_STATS.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-white/90 bg-white/85 p-3.5 shadow-sm"
                    >
                      <span className={`inline-flex rounded-lg p-1.5 ${stat.color}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <p className="mt-2 text-2xl font-black text-slate-900">{stat.value}</p>
                      <p className="text-[11px] font-bold text-slate-700">{stat.label}</p>
                      <p className="text-[10px] text-slate-500">{stat.sub}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/dashboard/campaigns"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-900 to-emerald-800 px-5 py-3 text-xs font-bold text-white shadow-md shadow-emerald-800/25 transition hover:-translate-y-0.5 hover:from-emerald-900 hover:to-emerald-700"
                >
                  <MessageSquareHeart className="h-4 w-4" />
                  Launch WhatsApp CRM
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/r/brew-house-cafe"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/85 px-5 py-3 text-xs font-bold text-slate-800 shadow-xs transition hover:border-orange-300 hover:bg-white"
                >
                  <QrCode className="h-4 w-4 text-orange-500" />
                  Try Guest Opt-In
                </Link>
              </div>
            </div>

            {/* Right visual retention funnel bars */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-white/90 bg-white/92 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.06)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Automated Retention Loop
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                    ● Zero Manual Effort
                  </span>
                </div>

                <div className="mt-5 space-y-5">
                  {GROWTH_BARS.map((bar) => (
                    <div key={bar.label}>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span className="font-bold text-slate-800">{bar.label}</span>
                        <span className="font-extrabold text-slate-900">{bar.stat}</span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 p-0.5">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r shadow-xs ${bar.color}`}
                          style={{ width: `${bar.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-emerald-50 via-white to-emerald-50 px-4 py-3 text-xs">
                  <span className="font-semibold text-slate-600">Avg extra repeat revenue / cafe</span>
                  <span className="text-sm font-black text-emerald-700">₹48,000+ / mo</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

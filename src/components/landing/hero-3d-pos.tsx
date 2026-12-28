"use client";

import { useEffect, useState } from "react";
import {
  TrendingUp,
  Clock,
  QrCode,
  MessageSquareHeart,
  Sparkles,
  Wand2,
  Tag,
} from "lucide-react";

const MAGIC_DISCOUNTS = [
  { label: "10% OFF", sub: "First QR Scan", color: "from-amber-600 to-amber-500" },
  { label: "20% OFF", sub: "Birthday Treat", color: "from-slate-800 to-slate-700" },
  { label: "15% OFF", sub: "30-Day Win-Back", color: "from-emerald-900 to-emerald-800" },
  { label: "FREE DESSERT", sub: "Loyalty Magic", color: "from-emerald-500 to-teal-500" },
];

export function Hero3dPos() {
  const [tilt, setTilt] = useState({ rx: 4, ry: -6 });
  const [offerIdx, setOfferIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setOfferIdx((prev) => (prev + 1) % MAGIC_DISCOUNTS.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 12).toFixed(2)),
      ry: Number((x * 14).toFixed(2)),
    });
  }

  function handleMouseLeave() {
    setTilt({ rx: 4, ry: -6 });
  }

  const offer = MAGIC_DISCOUNTS[offerIdx]!;

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto w-full max-w-xl pb-6 pt-20 sm:pb-8 sm:pt-24"
      style={{ perspective: "1200px" }}
    >
      {/* Ambient glow behind 3D stage (pure radial gradient, zero filter blur) */}
      <div
        className="pointer-events-none absolute -inset-6 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(99,102,241,0.18) 0%, rgba(249,115,22,0.1) 48%, transparent 72%)",
        }}
      />

      <div
        className="relative transition-transform duration-300 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* 3D Magic Character + Wand + Popping Discount Burst ON TOP of POS */}
        <div
          className="animate-magic-bob pointer-events-none absolute -top-20 left-1/2 z-30 flex origin-bottom scale-[0.78] items-end gap-2 sm:-top-24 sm:scale-100"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Floating 3D Popping Discount Card from Magic */}
          <div
            key={offer.label}
            className="animate-offer-pop mb-6 rounded-2xl border border-white/90 bg-white/95 px-3.5 py-2 shadow-[0_16px_36px_rgba(79,70,229,0.25)]"
          >
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm ${offer.color}`}
              >
                <Tag className="h-3.5 w-3.5" />
              </span>
              <div className="leading-tight">
                <p
                  className={`bg-gradient-to-r bg-clip-text text-sm font-black tracking-tight text-transparent ${offer.color}`}
                >
                  {offer.label}
                </p>
                <p className="text-[10px] font-bold text-slate-600">{offer.sub}</p>
              </div>
            </div>
          </div>

          {/* Stylized 3D Magician Hat + Glowing Wand */}
          <div className="relative flex flex-col items-center">
            {/* Orbiting Magic Sparkles */}
            <Sparkles
              className="animate-sparkle-pop absolute -left-5 -top-3 h-4 w-4 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]"
              style={{ animationDelay: "0s" }}
            />
            <Sparkles
              className="animate-sparkle-pop absolute -right-4 top-1 h-5 w-5 text-emerald-700 drop-shadow-[0_0_8px_rgba(99,102,241,0.9)]"
              style={{ animationDelay: "0.6s" }}
            />
            <Sparkles
              className="animate-sparkle-pop absolute -top-5 right-3 h-3.5 w-3.5 text-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.85)]"
              style={{ animationDelay: "1.1s" }}
            />

            {/* 3D Top Hat Crown */}
            <div className="relative h-12 w-14 rounded-t-2xl border border-emerald-600/50 bg-gradient-to-br from-emerald-700 via-emerald-700 to-slate-950 shadow-[inset_-6px_-4px_14px_rgba(0,0,0,0.45),inset_4px_4px_10px_rgba(255,255,255,0.35),0_12px_24px_rgba(79,70,229,0.45)]">
              {/* Glowing hatband */}
              <div className="absolute bottom-1 left-0 right-0 h-2.5 bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 shadow-[0_0_12px_rgba(251,146,60,0.7)]" />
              {/* Glossy highlight */}
              <div className="absolute left-2 top-2 h-6 w-2 rounded-full bg-white/30 blur-[1px]" />
            </div>
            {/* 3D Hat Brim */}
            <div className="-mt-0.5 h-3.5 w-24 rounded-full border border-emerald-600/40 bg-gradient-to-r from-slate-900 via-emerald-900 to-slate-900 shadow-[0_10px_22px_rgba(15,23,42,0.4),inset_0_2px_4px_rgba(255,255,255,0.3)]" />

            {/* Animated Magic Wand */}
            <div className="animate-wand-wave absolute -right-7 bottom-2 flex items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 p-1.5 text-white shadow-[0_0_18px_rgba(251,146,60,0.75)]">
              <Wand2 className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Main Frosted Glass POS Terminal */}
        <div
          className="rounded-3xl border border-white/90 bg-white/85 p-4 shadow-[0_24px_60px_-15px_rgba(79,70,229,0.2),inset_0_1px_0_rgba(255,255,255,0.95)] sm:p-5"
          style={{ transform: "translateZ(20px)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400 shadow-xs" />
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 shadow-xs" />
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-xs" />
              <span className="ml-1 truncate text-xs font-extrabold tracking-tight text-slate-800 sm:ml-2">
                Brew House Cafe — Master POS
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 sm:text-[11px]">
              ● Live Sync
            </span>
          </div>

          {/* 3D Glass KPI Tiles */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            <div className="col-span-2 rounded-2xl border border-white/90 bg-gradient-to-br from-emerald-50 to-white p-3.5 shadow-sm sm:col-span-1">
              <p className="text-[11px] font-bold text-emerald-900">Today&apos;s Sales</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">₹28,450</p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                <TrendingUp className="h-3 w-3" /> +18%
              </p>
            </div>

            <div className="rounded-2xl border border-white/90 bg-gradient-to-br from-orange-50 to-white p-3.5 shadow-sm">
              <p className="text-[11px] font-bold text-orange-700">Floor Tables</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">6 / 8</p>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-500">2 vacant</p>
            </div>

            <div className="rounded-2xl border border-white/90 bg-gradient-to-br from-emerald-50 to-white p-3.5 shadow-sm">
              <p className="text-[11px] font-bold text-emerald-700">Avg KOT</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">7 min</p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                <Clock className="h-3 w-3" /> Fast prep
              </p>
            </div>
          </div>

          {/* Live KOT Glass List */}
          <div className="mt-4 rounded-2xl border border-white/80 bg-slate-50/80 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
              <span>Live Kitchen Display (KDS)</span>
              <span className="text-emerald-800">5% GST Auto</span>
            </div>
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl border border-white/90 bg-white/85 px-3 py-2 text-xs shadow-xs">
                <span className="font-bold text-slate-900">Table 2 • Aarav</span>
                <span className="text-slate-500">2x Hazelnut Cold Brew</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 sm:text-xs">
                  PREPARING
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl border border-white/90 bg-white/85 px-3 py-2 text-xs shadow-xs">
                <span className="font-bold text-slate-900">Table 4 • Priya</span>
                <span className="text-slate-500">1x Truffle Croissant</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 sm:text-xs">
                  READY
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Floating 3D QR Object (Top Right) */}
        <div className="animate-float-slow absolute -right-4 top-6 hidden rounded-2xl border border-white/90 bg-white/92 p-3.5 shadow-[0_18px_40px_rgba(249,115,22,0.18)] sm:block">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-600 to-amber-500 text-white shadow-md shadow-orange-500/30">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-slate-900">Table QR Scan</p>
              <p className="text-[10px] font-semibold text-orange-600">Shared Bill + 10% OFF</p>
            </div>
          </div>
        </div>

        {/* Floating 3D WhatsApp + AI Pill (Bottom Left) */}
        <div className="animate-float-reverse absolute -bottom-5 -left-4 hidden rounded-2xl border border-white/90 bg-white/92 p-3.5 shadow-[0_18px_40px_rgba(16,185,129,0.18)] sm:block">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/30">
              <MessageSquareHeart className="h-5 w-5" />
            </div>
            <div>
              <p className="flex items-center gap-1 text-[11px] font-extrabold text-slate-900">
                Auto Birthday CRM <Sparkles className="h-3 w-3 text-emerald-800" />
              </p>
              <p className="text-[10px] font-semibold text-emerald-700">+42% Repeat Walk-Ins</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

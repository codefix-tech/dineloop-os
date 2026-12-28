"use client";

import { useState } from "react";
import Link from "next/link";
import { MonitorSmartphone, ChefHat, QrCode, Users, BarChart3, ArrowRight } from "lucide-react";

const SCREENS = [
  {
    id: "pos",
    num: "01",
    label: "Master POS",
    icon: MonitorSmartphone,
    headline: "2-Column Counter Billing & Visual Floor Plan",
    desc: "Color-coded Vacant vs. Occupied tables, Dine-In / Takeaway / Delivery modes, 5% GST invoicing, and UPI/Cash/Card settlement.",
    href: "/dashboard/pos",
    cta: "Open Live POS",
    previewItems: [
      { left: "Table 1 • Available", right: "Green", badge: "bg-emerald-100 text-emerald-700" },
      { left: "Table 2 • Occupied", right: "₹1,240", badge: "bg-amber-100 text-amber-800" },
      { left: "CGST 2.5% + SGST 2.5%", right: "Auto", badge: "bg-emerald-100 text-emerald-900" },
    ],
  },
  {
    id: "kds",
    num: "02",
    label: "Kitchen (KDS)",
    icon: ChefHat,
    headline: "Real-Time Kitchen Order Tickets & Prep Timers",
    desc: "Eliminate paper KOT chaos with live elapsed minute timers (turning amber at 10m and red at 15m) and instant status buttons.",
    href: "/dashboard/orders",
    cta: "Open Kitchen Board",
    previewItems: [
      { left: "Table 4 • 2x Cold Brew", right: "2m • PREPARING", badge: "bg-amber-100 text-amber-800" },
      { left: "Table 1 • Truffle Croissant", right: "6m • READY", badge: "bg-emerald-100 text-emerald-700" },
      { left: "Takeaway • Iced Latte", right: "0m • PENDING", badge: "bg-emerald-100 text-emerald-900" },
    ],
  },
  {
    id: "qr",
    num: "03",
    label: "Smart QR Menu",
    icon: QrCode,
    headline: "Scan, Order, Ask Hinglish AI & Unlock Coupons",
    desc: "Guests scan table QRs to place shared table orders, ask the grounded AI assistant in English/Hinglish, and claim welcome rewards.",
    href: "/r/brew-house-cafe",
    cta: "Preview Guest QR",
    previewItems: [
      { left: "Shared Table Cart", right: "Live Sync", badge: "bg-emerald-100 text-emerald-700" },
      { left: "Hinglish Menu AI", right: "Veg / Cold Brew", badge: "bg-emerald-100 text-emerald-700" },
      { left: "Welcome Coupon", right: "WLCM-10% OFF", badge: "bg-orange-100 text-orange-700" },
    ],
  },
  {
    id: "crm",
    num: "04",
    label: "WhatsApp CRM",
    icon: Users,
    headline: "Automated Birthday & 30-Day Win-Back Engine",
    desc: "Capture verified +91 WhatsApp numbers & birthdays at the table, then automatically bring guests back on slow weekdays.",
    href: "/dashboard/campaigns",
    cta: "View Campaigns",
    previewItems: [
      { left: "Birthday Sweep (9:00 AM IST)", right: "20% OFF", badge: "bg-rose-100 text-rose-700" },
      { left: "30-Day Inactive Win-Back", right: "15% OFF", badge: "bg-amber-100 text-amber-800" },
      { left: "Atomic Coupon Redeemer", right: "Single-Use", badge: "bg-emerald-100 text-emerald-900" },
    ],
  },
  {
    id: "reports",
    num: "05",
    label: "Backoffice Reports",
    icon: BarChart3,
    headline: "Live Sales, GST & Payment Tender Analytics",
    desc: "Track gross revenue, GST collected, UPI vs. Cash vs. Card breakdown, and top-selling dishes in one browser dashboard.",
    href: "/dashboard/reports",
    cta: "Open Reports",
    previewItems: [
      { left: "UPI Settlements", right: "₹18,200", badge: "bg-emerald-100 text-emerald-700" },
      { left: "Cash & Card", right: "₹10,250", badge: "bg-emerald-100 text-emerald-700" },
      { left: "GST Collected (5%)", right: "₹1,355", badge: "bg-emerald-100 text-emerald-900" },
    ],
  },
];

export function FiveProducts() {
  const [activeId, setActiveId] = useState("pos");
  const current = SCREENS.find((s) => s.id === activeId) ?? SCREENS[0]!;
  const Icon = current.icon;

  return (
    <section id="five-products" className="relative z-10 py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800">
            Five Products
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Every Screen Your Restaurant Runs On.
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            Switch between the 5 live screens powering your front-of-house, kitchen, guest tables, and backoffice.
          </p>
        </div>

        {/* 5 Glass Screen Tabs */}
        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {SCREENS.map((s) => {
            const TabIcon = s.icon;
            const isActive = s.id === activeId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveId(s.id)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition ${
                  isActive
                    ? "border-emerald-700 bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md shadow-emerald-900/15"
                    : "border-white/80 bg-white/80 text-slate-700 hover:bg-white"
                }`}
              >
                <span className="opacity-70">{s.num}</span>
                <TabIcon className="h-4 w-4" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Screen Detail Glass Card */}
        <div className="mt-8 grid items-center gap-6 rounded-3xl border border-white/90 bg-white/88 p-5 shadow-[0_20px_50px_rgba(31,38,135,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] sm:gap-8 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-800 to-orange-500 text-white shadow-md">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-2xl font-extrabold text-slate-900">{current.headline}</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{current.desc}</p>
            <Link
              href={current.href}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-800 px-5 py-3 text-xs font-bold text-white shadow-md shadow-emerald-900/15 transition hover:bg-emerald-900"
            >
              {current.cta}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3 lg:col-span-6">
            {current.previewItems.map((row) => (
              <div
                key={row.left}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-xs sm:py-3.5"
              >
                <span className="text-sm font-bold text-slate-800">{row.left}</span>
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${row.badge}`}>
                  {row.right}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

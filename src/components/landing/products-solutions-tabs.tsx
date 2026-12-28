"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MonitorSmartphone,
  ChefHat,
  QrCode,
  MessageSquareHeart,
  Bot,
  BarChart3,
  Coffee,
  UtensilsCrossed,
  Store,
  Flame,
  Building2,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const MIDDLE_HIGHLIGHTS = [
  "3-Click GST Billing & Thermal Receipts",
  "Shared Multi-Guest Table QR Ordering",
  "Live Kitchen Display (KDS) with Prep Timers",
  "Automated Birthday & 30-Day Win-Back WhatsApp",
  "Hinglish AI Menu Assistant for Walk-In Guests",
];

const PRODUCT_ITEMS = [
  {
    title: "Master POS Terminal",
    desc: "Fast 2-column counter billing for Dine-In, Takeaway & Delivery with visual floor plans, 5% GST, and UPI/Cash/Card settlement.",
    icon: MonitorSmartphone,
    gradient: "from-emerald-900 to-emerald-800",
    href: "/dashboard/pos",
    cta: "Open POS Billing",
  },
  {
    title: "Kitchen Display (KDS)",
    desc: "Real-time KOT tickets with live prep timers, color-coded delay alerts, and one-tap status updates.",
    icon: ChefHat,
    gradient: "from-amber-600 to-amber-500",
    href: "/dashboard/orders",
    cta: "Open Kitchen Board",
  },
  {
    title: "Scan, Order & Pay QR",
    desc: "Table-specific QR codes let multiple guests add items to one shared bill and track order status live.",
    icon: QrCode,
    gradient: "from-emerald-500 to-teal-500",
    href: "/r/brew-house-cafe",
    cta: "Try Guest QR",
  },
  {
    title: "WhatsApp CRM & Loyalty",
    desc: "Capture guest birthdays & phone numbers at the table; auto-dispatch welcome, birthday, and win-back coupons.",
    icon: MessageSquareHeart,
    gradient: "from-slate-800 to-slate-700",
    href: "/dashboard/campaigns",
    cta: "View Campaigns",
  },
  {
    title: "Hinglish AI Menu Assistant",
    desc: "Grounded AI Q&A helper so guests can ask for veg, cold brew, or low-sugar options in English or Hinglish.",
    icon: Bot,
    gradient: "from-emerald-900 to-emerald-800",
    href: "/r/brew-house-cafe",
    cta: "Test Menu AI",
  },
  {
    title: "Sales & GST Reports",
    desc: "Track gross revenue, GST collected, UPI/Cash/Card tender splits, and top-selling dishes in real time.",
    icon: BarChart3,
    gradient: "from-emerald-800 to-emerald-700",
    href: "/dashboard/reports",
    cta: "Open Reports",
  },
];

const SOLUTION_ITEMS = [
  {
    title: "Cafés & Bakeries",
    desc: "Speed up counter coffee orders, print table tent QRs, and bring weekday regulars back with automated birthday treats.",
    icon: Coffee,
    gradient: "from-amber-600 to-amber-500",
    href: "/r/brew-house-cafe",
    cta: "Preview Cafe Flow",
  },
  {
    title: "Fine Dine Restaurants",
    desc: "Visual table floor plan showing Vacant vs. Occupied tables, shared multi-guest table sessions, and KOT prep timers.",
    icon: UtensilsCrossed,
    gradient: "from-emerald-900 to-emerald-800",
    href: "/dashboard/pos",
    cta: "Open Floor Plan",
  },
  {
    title: "QSR & Takeaways",
    desc: "Zero-friction takeaway billing with 5% GST, instant UPI/Cash/Card settlement, and printable thermal receipts.",
    icon: Store,
    gradient: "from-emerald-500 to-teal-500",
    href: "/dashboard/pos",
    cta: "Try Quick Billing",
  },
  {
    title: "Cloud Kitchens",
    desc: "Centralized kitchen ticket board with elapsed minute alerts and live dish availability toggles across your menu.",
    icon: Flame,
    gradient: "from-slate-800 to-slate-700",
    href: "/dashboard/orders",
    cta: "Open KDS Queue",
  },
  {
    title: "Multi-Outlet & Teams",
    desc: "Role-based Owner, Manager, and Staff logins with strict restaurant isolation and team management.",
    icon: Building2,
    gradient: "from-emerald-800 to-emerald-700",
    href: "/dashboard/settings",
    cta: "Manage Team",
  },
];

export function ProductsSolutionsTabs() {
  const [tab, setTab] = useState<"products" | "solutions">("products");
  const [hlIndex, setHlIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHlIndex((prev) => (prev + 1) % MIDDLE_HIGHLIGHTS.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const items = tab === "products" ? PRODUCT_ITEMS : SOLUTION_ITEMS;

  return (
    <section id="products" className="relative z-10 py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Changing / Rotating Spotlight Bar in Middle of Page */}
        <div className="mx-auto mb-8 flex max-w-2xl flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/90 bg-white/88 px-4 py-2.5 text-center shadow-[0_8px_30px_rgba(79,70,229,0.06)] sm:px-5 sm:py-3">
          <Sparkles className="h-4 w-4 shrink-0 text-orange-500" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Now Live:
          </span>
          <span className="text-sm font-extrabold text-emerald-900 transition-all">
            {MIDDLE_HIGHLIGHTS[hlIndex]}
          </span>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-800">
              Products &amp; Solutions
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
              {tab === "products"
                ? "Unified Restaurant Product Suite"
                : "Tailored Solutions by Format"}
            </h2>
          </div>

          <div className="inline-flex rounded-2xl border border-white/90 bg-white/85 p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setTab("products")}
              className={`rounded-xl px-5 py-2 text-xs font-extrabold transition ${
                tab === "products"
                  ? "bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Products (6)
            </button>
            <button
              type="button"
              onClick={() => setTab("solutions")}
              className={`rounded-xl px-5 py-2 text-xs font-extrabold transition ${
                tab === "solutions"
                  ? "bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Solutions (5)
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group flex flex-col justify-between rounded-3xl border border-white/90 bg-white/85 p-6 shadow-[0_12px_36px_rgba(31,38,135,0.05),inset_0_1px_0_rgba(255,255,255,0.95)] transition duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-[0_20px_48px_rgba(79,70,229,0.1)]"
              >
                <div>
                  <div
                    className={`inline-flex rounded-2xl bg-gradient-to-br p-3.5 text-white shadow-lg transition group-hover:scale-105 ${item.gradient}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
                <Link
                  href={item.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800 transition group-hover:gap-2.5 hover:text-emerald-900"
                >
                  {item.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

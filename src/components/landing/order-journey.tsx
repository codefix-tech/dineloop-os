"use client";

import { useEffect, useState } from "react";
import { Play, Pause, QrCode, MonitorSmartphone, ChefHat, Utensils, Receipt, MessageSquareHeart, BarChart3 } from "lucide-react";

const STEPS = [
  {
    num: "01",
    tag: "Smart QR Menu",
    title: "Guest scans Table 4 QR & orders together",
    desc: "Two friends at Table 4 scan the table tent QR, ask the Hinglish AI assistant, add 2x Hazelnut Cold Brew & 1x Truffle Croissant, and unlock a 10% welcome coupon.",
    badge: "Table 4 • Shared Cart",
    metric: "₹820 Subtotal",
    icon: QrCode,
    color: "from-amber-600 to-amber-500",
  },
  {
    num: "02",
    tag: "Master POS",
    title: "Order syncs to the Counter POS & Floor Plan",
    desc: "Table 4 turns Amber (Occupied) on the visual floor plan with live running bill total and 5% GST (CGST + SGST) calculated automatically.",
    badge: "POS Floor Plan",
    metric: "Occupied • ₹861",
    icon: MonitorSmartphone,
    color: "from-emerald-900 to-emerald-800",
  },
  {
    num: "03",
    tag: "Kitchen Display (KDS)",
    title: "KOT fires instantly with a live prep timer",
    desc: "Kitchen staff see the ticket immediately with cooking notes ('less sugar') and a live elapsed timer turning amber at 10m.",
    badge: "KOT #1042",
    metric: "PREPARING • 2m",
    icon: ChefHat,
    color: "from-slate-800 to-slate-700",
  },
  {
    num: "04",
    tag: "Table Service",
    title: "Chef marks Ready → Server delivers to Table 4",
    desc: "One tap updates the order status to READY and SERVED, syncing back to the guest's phone on the table.",
    badge: "Order Status",
    metric: "SERVED",
    icon: Utensils,
    color: "from-emerald-500 to-teal-500",
  },
  {
    num: "05",
    tag: "Settle & GST Bill",
    title: "Settle via UPI / Cash / Card & print invoice",
    desc: "Cashier applies the guest's coupon, settles via UPI, prints the thermal GST invoice, and frees Table 4 back to Green (Available).",
    badge: "INV-261226-A4K9",
    metric: "PAID via UPI",
    icon: Receipt,
    color: "from-emerald-800 to-emerald-700",
  },
  {
    num: "06",
    tag: "WhatsApp CRM",
    title: "Auto Birthday & 30-day Win-Back triggered",
    desc: "Guest profile is saved with visit count & birthday. On their birthday or after 30 days inactive, WhatsApp Cloud API sends a comeback coupon.",
    badge: "Automated Retention",
    metric: "+42% Repeat Visits",
    icon: MessageSquareHeart,
    color: "from-emerald-600 to-green-500",
  },
  {
    num: "07",
    tag: "Sales Reports",
    title: "Real-time revenue, GST & top dishes updated",
    desc: "Owner sees today's gross sales, GST collected, UPI vs. Cash split, and top-selling items on one clean dashboard.",
    badge: "Live Analytics",
    metric: "₹28,450 Today",
    icon: BarChart3,
    color: "from-emerald-600 to-emerald-800",
  },
];

export function OrderJourney() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [playing]);

  const current = STEPS[active]!;
  const Icon = current.icon;

  return (
    <section id="journey" className="relative z-10 py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-800">
              End-to-End Flow
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
              One Order, From QR Scan to Sales Report.
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Follow a single dine-in order through DineLoop OS—auto-playing or click any step.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/90 bg-white/88 px-4 py-2 text-xs font-extrabold text-slate-800 shadow-sm transition hover:bg-white"
          >
            {playing ? <Pause className="h-3.5 w-3.5 text-emerald-800" /> : <Play className="h-3.5 w-3.5 text-emerald-600" />}
            {playing ? "Pause Journey" : "Play Journey"}
            <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-900">
              {current.num} / 07
            </span>
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Step Selector Pills */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-5 lg:grid-cols-1">
            {STEPS.map((s, idx) => (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  setActive(idx);
                  setPlaying(false);
                }}
                className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                  idx === active
                    ? "border-emerald-300 bg-white/95 shadow-md shadow-emerald-800/10"
                    : "border-white/70 bg-white/45 text-slate-600 hover:bg-white/70"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                    idx === active
                      ? `bg-gradient-to-br text-white ${s.color}`
                      : "bg-slate-200/70 text-slate-600"
                  }`}
                >
                  {s.num}
                </span>
                <span className="truncate text-xs font-bold text-slate-900">{s.tag}</span>
              </button>
            ))}
          </div>

          {/* Active Step Glass Stage */}
          <div className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-3xl border border-white/90 bg-white/88 p-8 shadow-[0_20px_50px_rgba(79,70,229,0.08),inset_0_1px_0_rgba(255,255,255,0.95)]">
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${current.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
                    Step {current.num} • {current.tag}
                  </span>
                </div>

                <h3 className="mt-6 text-2xl font-extrabold text-slate-900">
                  {current.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {current.desc}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/80 px-4 py-3 shadow-xs">
                <span className="text-xs font-bold text-slate-500">{current.badge}</span>
                <span className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
                  {current.metric}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
